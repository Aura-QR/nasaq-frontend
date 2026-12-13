import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { marksError, serializeQuestion } from "@/utils/examQuestions";
import {
  getClassesRaw,
  getMyTeacherClassesRaw,
} from "@/APIs/school/classes";
import { getEnrollmentsRaw } from "@/APIs/school/enrollments";
import { getGradesCriteriaRaw } from "@/APIs/school/gradesCriteria";
import {
  fetchTeacherAssignments,
  getMyTeacherLecturesRaw,
} from "@/APIs/school/lectures";
import { getSubjectOfferingByIdRaw } from "@/APIs/school/subjectOfferings";
import { getMyTeacherSubjectsRaw } from "@/APIs/school/subjects";
import { getMyTeacherProfileRaw } from "@/APIs/school/teachers";
import { addExam, editExam, fetchSingleExam } from "@/APIs/school/exams";

import {
  buildLectureClassesMap,
  collectOfferingCandidates,
  computeEnabledExamTypes,
  countCompletedQuestions,
  createQuestion,
  extractCollection,
  extractEntity,
  extractExamEntity,
  filterAvailableClasses,
  getEnrollmentCount,
  getErrorMessage,
  getExamOffering,
  isFailedResponse,
  mergeEligibleTeacherClasses,
  normalizeId,
  validateExamBuilderForm,
} from "./examBuilder.logic";

const enrichTeacherClasses = async (items) =>
  Promise.all(
    items.map(async (classEntity) => {
      const classId = normalizeId(classEntity);
      if (!classId) return classEntity;
      try {
        const response = await getEnrollmentsRaw({
          classId,
          page: 1,
          limit: 1000,
        });
        return { ...classEntity, studentsCount: getEnrollmentCount(response) };
      } catch {
        // A failed request must not be presented as a verified zero.
        return classEntity;
      }
    })
  );

export const useExamBuilder = ({
  variant = "teacher",
  gradingSystem = "flexible",
} = {}) => {
  const isTeacherVariant = variant === "teacher";
  const ministry = isTeacherVariant && gradingSystem === "ministry";

  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingExam, setLoadingExam] = useState(Boolean(id));
  const [loadedExamId, setLoadedExamId] = useState("");
  const [makeupOriginal, setMakeupOriginal] = useState(null);
  const isMakeupEdit = isTeacherVariant && isEdit && Boolean(makeupOriginal);
  const [saving, setSaving] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [offerings, setOfferings] = useState([]);
  const [classes, setClasses] = useState([]);
  // The timetable's answer to «which classes do I teach this subject in»:
  // offering id → class ids. The server accepts an exam only for these.
  const [lectureClasses, setLectureClasses] = useState(null);

  const [subjectOfferingId, setSubjectOfferingId] = useState("");
  const [classIds, setClassIds] = useState([]);
  const [examType, setExamType] = useState("quiz");
  const [examMaxGrade, setExamMaxGrade] = useState(10);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [duration, setDuration] = useState(30);
  const [loadedGrade, setLoadedGrade] = useState(null);
  const [questions, setQuestions] = useState([createQuestion()]);
  const [validationErrors, setValidationErrors] = useState({});

  const [criteriaLoading, setCriteriaLoading] = useState(false);
  const [selectedCriteria, setSelectedCriteria] = useState(null);
  const [criteriaChecked, setCriteriaChecked] = useState(false);
  const [criteriaError, setCriteriaError] = useState("");

  const loadOptions = useCallback(async () => {
    setLoadingOptions(true);
    setOptionsError("");

    try {
      const baseRequests = [
        getMyTeacherProfileRaw(),
        getMyTeacherClassesRaw(),
        getMyTeacherSubjectsRaw(),
      ];

      if (isTeacherVariant) {
        baseRequests.push(
          getClassesRaw({ page: 1, limit: 1000 }),
          getMyTeacherLecturesRaw()
        );
      }

      const [
        profileResult,
        classesResult,
        subjectsResult,
        schoolClassesResult,
        lecturesResult,
      ] = await Promise.allSettled(baseRequests);

      if (isTeacherVariant && lecturesResult?.status === "fulfilled") {
        setLectureClasses(
          buildLectureClassesMap(
            extractCollection(lecturesResult.value, ["lectures"])
          )
        );
      }

      const profile =
        profileResult.status === "fulfilled"
          ? extractEntity(profileResult.value)
          : null;
      const teacherId = normalizeId(profile);

      const myClasses =
        classesResult.status === "fulfilled"
          ? extractCollection(classesResult.value, ["myClasses"])
          : [];
      const mySubjects =
        subjectsResult.status === "fulfilled"
          ? extractCollection(subjectsResult.value, ["teacherSubjects"])
          : [];

      let assignments = [];

      try {
        const assignmentResponse = await fetchTeacherAssignments(
          {
            ...(teacherId ? { teacherId } : {}),
            page: 1,
            limit: 500,
          },
          { force: true }
        );

        if (isFailedResponse(assignmentResponse)) {
          assignments = [];
        } else {
          assignments = extractCollection(assignmentResponse, [
            "assignments",
            "teacherAssignments",
          ]);
        }

        if (teacherId) {
          assignments = assignments.filter((assignment) => {
            const assignedTeacherId = normalizeId(
              assignment?.teacherId || assignment?.teacher
            );

            return !assignedTeacherId || assignedTeacherId === teacherId;
          });
        }
      } catch {
        assignments = [];
      }

      const rawCandidates = collectOfferingCandidates([
        ...assignments,
        ...myClasses,
        ...mySubjects,
      ]);

      const hydrated = [];
      const pendingIds = [];

      rawCandidates.forEach((candidate) => {
        if (candidate && typeof candidate === "object") {
          const candidateId = normalizeId(candidate);
          if (candidateId) hydrated.push(candidate);
          return;
        }

        const candidateId = normalizeId(candidate);
        if (candidateId) pendingIds.push(candidateId);
      });

      const uniquePendingIds = [...new Set(pendingIds)].filter(
        (candidateId) =>
          !hydrated.some((item) => normalizeId(item) === candidateId)
      );

      if (uniquePendingIds.length) {
        const responses = await Promise.allSettled(
          uniquePendingIds.map((candidateId) =>
            getSubjectOfferingByIdRaw(candidateId)
          )
        );

        responses.forEach((result) => {
          if (result.status !== "fulfilled") return;
          const entity = extractEntity(result.value);
          if (entity && normalizeId(entity)) hydrated.push(entity);
        });
      }

      const uniqueOfferings = Array.from(
        new Map(
          hydrated
            .map((item) => [normalizeId(item), item])
            .filter(([offeringId]) => Boolean(offeringId))
        ).values()
      );

      if (isTeacherVariant) {
        // An assignment with classId=null means all classes in its grade.
        // Teacher-specific class lists may omit these classes, so resolve them
        // from the school's actual class records rather than guessed identifiers.
        const schoolClasses =
          schoolClassesResult?.status === "fulfilled"
            ? extractCollection(schoolClassesResult.value, ["classes"])
            : [];
        const mergedClasses = mergeEligibleTeacherClasses({
          myClasses,
          schoolClasses,
          assignments,
        });
        setClasses(await enrichTeacherClasses(mergedClasses));
      } else {
        setClasses(myClasses);
      }

      setOfferings(uniqueOfferings);

      if (!uniqueOfferings.length) {
        setOptionsError(
          "لا توجد مادة دراسية مرتبطة بحسابك كـ Subject Offering. راجع تعيينات المعلم من الإدارة."
        );
      }
    } catch (error) {
      setClasses([]);
      setOfferings([]);
      setOptionsError(getErrorMessage(error, "تعذر تحميل مواد وفصول المعلم"));
    } finally {
      setLoadingOptions(false);
    }
  }, [isTeacherVariant]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    if (!isEdit || !id || loadingOptions || loadedExamId === id) {
      if (!isEdit) {
        setLoadingExam(false);
      }
      return;
    }

    let active = true;

    const loadCurrentExam = async () => {
      setLoadingExam(true);

      try {
        const response = await fetchSingleExam(id);

        if (isFailedResponse(response)) {
          throw new Error(
            typeof response === "string"
              ? response
              : response?.message || "تعذر تحميل بيانات الاختبار"
          );
        }

        const exam = extractExamEntity(response);

        if (!exam) {
          throw new Error("لم يتم العثور على بيانات الاختبار");
        }

        let offering = getExamOffering(exam);
        const offeringId = normalizeId(
          exam?.subjectOfferingId ||
            offering ||
            exam?.gradesCriteria?.subjectOfferingId
        );

        if (!offering && offeringId) {
          try {
            const offeringResponse = await getSubjectOfferingByIdRaw(
              offeringId
            );
            offering = extractEntity(offeringResponse);
          } catch {
            offering = null;
          }
        }

        if (!active) return;

        if (offering && offeringId) {
          setOptionsError("");
          setOfferings((previous) => {
            const next = [...previous];
            const index = next.findIndex(
              (item) => normalizeId(item) === offeringId
            );

            if (index >= 0) {
              next[index] = { ...next[index], ...offering };
            } else {
              next.push(offering);
            }

            return next;
          });
        }

        const examClasses = Array.isArray(exam?.classes)
          ? exam.classes.filter((item) => item && typeof item === "object")
          : [];

        if (examClasses.length) {
          setClasses((previous) => {
            const map = new Map(
              previous
                .map((item) => [normalizeId(item), item])
                .filter(([key]) => Boolean(key))
            );

            examClasses.forEach((item) => {
              const classId = normalizeId(item);
              if (classId) {
                map.set(classId, {
                  ...(map.get(classId) || {}),
                  ...item,
                });
              }
            });

            return Array.from(map.values());
          });
        }

        const nextClassIds = (
          Array.isArray(exam?.classIds) && exam.classIds.length
            ? exam.classIds
            : examClasses
        )
          .map(normalizeId)
          .filter(Boolean);

        setSubjectOfferingId(offeringId);
        setClassIds(nextClassIds);
        setExamType(exam?.examType || "quiz");
        setLoadedGrade(exam?.grade ?? null);

        if (isTeacherVariant) {
          setMakeupOriginal(
            exam?.originalExam ||
              (exam?.originalExamId || exam?.isMakeup
                ? { title: exam?.originalTitle || "الاختبار الأصلي" }
                : null)
          );
        }

        setStartDate(exam?.startDate ? String(exam.startDate).slice(0, 10) : "");
        setEndDate(exam?.endDate ? String(exam.endDate).slice(0, 10) : "");
        setDuration(Number(exam?.duration || 30));

        const nextQuestions = Array.isArray(exam?.questions)
          ? exam.questions.map((question) => createQuestion(question))
          : [];

        setQuestions(
          nextQuestions.length ? nextQuestions : [createQuestion()]
        );
        setValidationErrors({});
        setLoadedExamId(id);
      } catch (error) {
        if (!active) return;
        toast.error(getErrorMessage(error, "تعذر تحميل بيانات الاختبار"));
      } finally {
        if (active) {
          setLoadingExam(false);
        }
      }
    };

    loadCurrentExam();

    return () => {
      active = false;
    };
  }, [id, isEdit, isTeacherVariant, loadingOptions, loadedExamId]);

  const selectedOffering = useMemo(
    () =>
      offerings.find(
        (offering) => normalizeId(offering) === subjectOfferingId
      ) || null,
    [offerings, subjectOfferingId]
  );

  useEffect(() => {
    let active = true;

    const loadCriteria = async () => {
      setSelectedCriteria(null);
      setCriteriaError("");
      setCriteriaChecked(false);

      if (!subjectOfferingId) {
        setCriteriaLoading(false);
        return;
      }

      setCriteriaLoading(true);

      try {
        const response = await getGradesCriteriaRaw({
          subjectOfferingId,
          page: 1,
          limit: 100,
        });

        if (!active) return;

        const rows = extractCollection(response, [
          "gradesCriteria",
          "criteria",
        ]);

        setSelectedCriteria(rows[0] || null);
        setCriteriaChecked(true);
      } catch (error) {
        if (!active) return;

        setSelectedCriteria(null);
        setCriteriaChecked(false);
        setCriteriaError(
          getErrorMessage(error, "تعذر التحقق من توزيع درجات المادة")
        );
      } finally {
        if (active) {
          setCriteriaLoading(false);
        }
      }
    };

    loadCriteria();

    return () => {
      active = false;
    };
  }, [subjectOfferingId]);

  const hasGradesCriteria = Boolean(selectedCriteria);

  const enabledExamTypes = useMemo(
    () =>
      computeEnabledExamTypes({
        ministry,
        selectedOffering,
        selectedCriteria,
      }),
    [ministry, selectedOffering, selectedCriteria]
  );

  const availableClasses = useMemo(
    () =>
      filterAvailableClasses({
        classes,
        selectedOffering,
        subjectOfferingId,
        lectureClasses: isTeacherVariant ? lectureClasses : null,
        fallbackToAllClasses: !isTeacherVariant,
      }),
    [classes, selectedOffering, subjectOfferingId, lectureClasses, isTeacherVariant]
  );

  useEffect(() => {
    if (isMakeupEdit) return;
    const allowedIds = new Set(availableClasses.map(normalizeId));
    setClassIds((previous) =>
      previous.filter((classId) => allowedIds.has(classId))
    );
  }, [availableClasses, isMakeupEdit]);

  // Ministry: switching to a continuous subject drops a «نهائي» already chosen.
  useEffect(() => {
    if (
      ministry &&
      !isEdit &&
      examType === "final" &&
      !enabledExamTypes.has("final")
    ) {
      setExamType("quiz");
      setExamMaxGrade(10);
    }
  }, [ministry, isEdit, examType, enabledExamTypes]);

  useEffect(() => {
    if (isMakeupEdit || !criteriaChecked || !selectedCriteria || !examType) {
      return;
    }

    if (!enabledExamTypes.has(examType)) {
      setExamType("");
    }
  }, [isMakeupEdit, criteriaChecked, selectedCriteria, enabledExamTypes, examType]);

  const updateQuestion = (questionIndex, patch) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex ? { ...question, ...patch } : question
      )
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) => {
        if (index !== questionIndex) return question;

        const oldValue = question.options[optionIndex];
        const nextOptions = question.options.map((option, currentIndex) =>
          currentIndex === optionIndex ? value : option
        );

        return {
          ...question,
          options: nextOptions,
          correctAnswer:
            question.correctAnswer === oldValue
              ? value
              : question.correctAnswer,
        };
      })
    );
  };

  const addQuestionCard = () => {
    setQuestions((previous) => [...previous, createQuestion()]);
  };

  const duplicateQuestion = (questionIndex) => {
    setQuestions((previous) => {
      const source = previous[questionIndex];
      const copy = createQuestion(source);
      const next = [...previous];
      next.splice(questionIndex + 1, 0, copy);
      return next;
    });
  };

  const removeQuestion = (questionIndex) => {
    if (questions.length === 1) {
      toast.info("يجب أن يحتوي الاختبار على سؤال واحد على الأقل");
      return;
    }

    setQuestions((previous) =>
      previous.filter((_, index) => index !== questionIndex)
    );
  };

  const toggleClass = (classId) => {
    if (isMakeupEdit) return;
    setClassIds((previous) =>
      previous.includes(classId)
        ? previous.filter((existingId) => existingId !== classId)
        : [...previous, classId]
    );
  };

  const handleSubjectOfferingChange = (value) => {
    setSubjectOfferingId(value);
    setValidationErrors((previous) => ({
      ...previous,
      subjectOfferingId: undefined,
    }));
  };

  const handleExamTypeChange = (value) => {
    setExamType(value);
    if (isTeacherVariant && ministry && !isEdit) {
      setExamMaxGrade(value === "final" ? 40 : 10);
    }
  };

  const validate = () => {
    const errors = validateExamBuilderForm({
      isTeacherVariant,
      isMakeupEdit,
      ministry,
      subjectOfferingId,
      criteriaChecked,
      hasGradesCriteria,
      examType,
      enabledExamTypes,
      classIds,
      availableClasses,
      startDate,
      endDate,
      duration,
      questions,
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isTeacherVariant && (saving || (isEdit && loadedExamId !== id))) return;

    if (
      isTeacherVariant &&
      !isMakeupEdit &&
      ministry &&
      examType === "final" &&
      !enabledExamTypes.has("final")
    ) {
      toast.error("هذه المادة تقويم مستمر أو لم يُحدَّد لها نوع تقويم ختامي");
      return;
    }

    if (
      isTeacherVariant &&
      !isMakeupEdit &&
      ministry &&
      (!Number.isFinite(Number(examMaxGrade)) ||
        Number(examMaxGrade) < 1 ||
        Number(examMaxGrade) > 100)
    ) {
      toast.error("الدرجة العظمى للاختبار يجب أن تكون بين 1 و100");
      return;
    }

    if (!validate()) {
      toast.error("راجع البيانات المطلوبة قبل الحفظ");
      return;
    }

    if (!isMakeupEdit && !ministry && criteriaChecked && !hasGradesCriteria) {
      toast.error(
        "لا يوجد توزيع درجات لهذه المادة. يجب على إدارة المدرسة تحديد توزيع الدرجات قبل إنشاء الامتحانات."
      );
      return;
    }

    const markValidation = marksError(questions);
    if (markValidation) {
      toast.error(markValidation);
      return;
    }

    const payload = isTeacherVariant
      ? {
          ...(!isMakeupEdit
            ? {
                subjectOfferingId,
                classIds:
                  examType === "final"
                    ? availableClasses.slice(0, 1).map(normalizeId)
                    : classIds,
                examType,
              }
            : {}),
          startDate,
          endDate,
          duration: Number(duration),
          ...(!isMakeupEdit && ministry && !isEdit
            ? { grade: Number(examMaxGrade) }
            : {}),
          questions: questions.map(serializeQuestion),
        }
      : {
          subjectOfferingId,
          classIds,
          examType,
          startDate,
          endDate,
          duration: Number(duration),
          questions: questions.map(serializeQuestion),
        };

    setSaving(true);

    try {
      const response = isEdit
        ? await editExam(payload, id)
        : await addExam(payload);

      if (isFailedResponse(response)) {
        toast.error(
          typeof response === "string"
            ? response
            : response?.message ||
                (isEdit ? "تعذر تعديل الاختبار" : "تعذر إنشاء الاختبار")
        );
        return;
      }

      toast.success(
        isEdit ? "تم تعديل الاختبار بنجاح" : "تم إنشاء الاختبار بنجاح"
      );
      navigate("/teacher/exams", { replace: true });
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          isEdit
            ? "حدث خطأ أثناء تعديل الاختبار"
            : "حدث خطأ أثناء إنشاء الاختبار"
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const completedQuestions = useMemo(
    () => countCompletedQuestions(questions),
    [questions]
  );

  const submitDisabled = isTeacherVariant
    ? saving ||
      loadingOptions ||
      loadingExam ||
      (isEdit && loadedExamId !== id) ||
      (!isMakeupEdit &&
        (criteriaLoading ||
          !offerings.length ||
          (!ministry && criteriaChecked && !hasGradesCriteria)))
    : saving ||
      loadingOptions ||
      loadingExam ||
      criteriaLoading ||
      !offerings.length ||
      (criteriaChecked && !hasGradesCriteria);

  const marksSummaryGrade = isTeacherVariant
    ? isEdit
      ? loadedGrade
      : ministry
        ? examMaxGrade
        : selectedCriteria?.grade
    : (loadedGrade ?? selectedCriteria?.grade);

  return {
    isTeacherVariant,
    ministry,
    isEdit,
    isMakeupEdit,
    makeupOriginal,
    navigate,
    loadingOptions,
    loadingExam,
    saving,
    optionsError,
    offerings,
    classes,
    lectureClasses,
    subjectOfferingId,
    classIds,
    examType,
    examMaxGrade,
    setExamMaxGrade,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    duration,
    setDuration,
    questions,
    setQuestions,
    validationErrors,
    criteriaLoading,
    criteriaChecked,
    criteriaError,
    hasGradesCriteria,
    enabledExamTypes,
    availableClasses,
    completedQuestions,
    submitDisabled,
    marksSummaryGrade,
    loadOptions,
    handleSubjectOfferingChange,
    handleExamTypeChange,
    toggleClass,
    updateQuestion,
    updateOption,
    addQuestionCard,
    duplicateQuestion,
    removeQuestion,
    handleSubmit,
  };
};
