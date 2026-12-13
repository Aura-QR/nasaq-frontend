import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { marksError, serializeQuestion } from "@/utils/examQuestions";
import { editExam } from "@/APIs/school/exams";
import { fetchGradesCriteria } from "@/APIs/school/gradesCriteria";
import { fetchAcademicYears } from "@/APIs/school/academicYears";
import { fetchTermsByAcademicYear } from "@/APIs/school/lectures";
import { useExam } from "@/utils/hooks/apis/useExam";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  buildExamInitialFormValues,
  createQuestion,
  criteriaMatchesSelection,
  extractList,
  findDirectAcademicYearId,
  getArray,
  getErrorMessage,
  getExamOffering,
  getResponseId,
  hasInvalidExamQuestions,
  normalizeId,
  validateExamDates,
} from "./examEdit.logic";

const resolveAcademicYearIdForTerm = async (exam, termId) => {
  const directYearId = findDirectAcademicYearId(exam);

  if (directYearId) {
    return directYearId;
  }

  if (!termId) {
    return "";
  }

  try {
    const yearsResponse = await fetchAcademicYears();

    if (yearsResponse?.status === false) {
      return "";
    }

    const years = extractList(yearsResponse);

    for (const year of years) {
      const yearId = normalizeId(year);

      if (!yearId) {
        continue;
      }

      const termsResponse = await fetchTermsByAcademicYear(yearId);

      if (termsResponse?.status === false) {
        continue;
      }

      const belongsToYear = extractList(termsResponse).some(
        (term) => normalizeId(term) === termId
      );

      if (belongsToYear) {
        return yearId;
      }
    }
  } catch {
    return "";
  }

  return "";
};

export const useExamEdit = () => {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm({
    defaultValues: {
      academicYearId: "",
      termId: "",
      gradeLevelId: "",
      subjectId: "",
      subjectOfferingId: "",
      examType: "",
      startDate: "",
      endDate: "",
      duration: "",
      questions: [createQuestion()],
      classIds: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  });

  const [loading, setLoading] = useState(false);
  const [gradesCriteriaLoading, setGradesCriteriaLoading] = useState(false);
  const [gradesCriteria, setGradesCriteria] = useState([]);
  const [yearTermIds, setYearTermIds] = useState(new Set());

  const subjectId = normalizeId(watch("subjectId"));
  const academicYearId = normalizeId(watch("academicYearId"));
  const termId = normalizeId(watch("termId"));
  const gradeLevelId = normalizeId(watch("gradeLevelId"));

  const navigate = useNavigate();
  const location = useLocation();
  const isTeacherMode = location.pathname.startsWith("/teacher/");
  const { id } = useParams();

  const { exam, loading: examLoading } = useExam(id);
  const [initializing, setInitializing] = useState(true);
  const criteriaPermissions = usePermissions("gradesCriteria");

  useEffect(() => {
    if (!exam) {
      if (!examLoading) {
        setInitializing(false);
      }
      return;
    }

    let active = true;

    const initializeForm = async () => {
      setInitializing(true);

      const offering = getExamOffering(exam);
      const resolvedTermId = normalizeId(
        offering?.termId || offering?.term || exam?.termId || exam?.term
      );

      const resolvedYearId = await resolveAcademicYearIdForTerm(
        exam,
        resolvedTermId
      );

      if (!active) {
        return;
      }

      reset(buildExamInitialFormValues(exam, resolvedYearId));
      setInitializing(false);
    };

    initializeForm();

    return () => {
      active = false;
    };
  }, [exam, examLoading, reset]);

  useEffect(() => {
    if (!academicYearId) {
      setYearTermIds(new Set());
      return;
    }

    let active = true;

    const loadYearTerms = async () => {
      const response = await fetchTermsByAcademicYear(academicYearId);

      if (!active) {
        return;
      }

      setYearTermIds(
        new Set(extractList(response).map(normalizeId).filter(Boolean))
      );
    };

    loadYearTerms();

    return () => {
      active = false;
    };
  }, [academicYearId]);

  useEffect(() => {
    if (!subjectId || !academicYearId) {
      setGradesCriteria([]);
      setGradesCriteriaLoading(false);
      return;
    }

    let active = true;

    const loadCriteria = async () => {
      setGradesCriteriaLoading(true);

      try {
        /*
         * أول محاولة للشكل الجديد:
         * subjectId + academicYearId.
         */
        let response = await fetchGradesCriteria({
          subjectId,
          academicYearId,
          page: 1,
          limit: 1000,
        });

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setGradesCriteria([]);
          toast.error(
            getErrorMessage(response, "حدث خطأ أثناء جلب توزيع الدرجات")
          );
          return;
        }

        let list = extractList(response);

        let matched = list.filter((criteria) =>
          criteriaMatchesSelection(criteria, {
            subjectId,
            academicYearId,
            termId,
            gradeLevelId,
            yearTermIds,
          })
        );

        /*
         * لو البحث المفلتر لم يجد شيئًا، نجلب القائمة
         * بدون subjectId/academicYearId حتى ندعم السجلات
         * القديمة المحفوظة بـ subjectOfferingId فقط.
         */
        if (matched.length === 0) {
          const fallbackResponse = await fetchGradesCriteria({
            page: 1,
            limit: 1000,
          });

          if (!active) {
            return;
          }

          if (fallbackResponse?.status !== false) {
            list = extractList(fallbackResponse);
            matched = list.filter((criteria) =>
              criteriaMatchesSelection(criteria, {
                subjectId,
                academicYearId,
                termId,
                gradeLevelId,
                yearTermIds,
              })
            );
          }
        }

        setGradesCriteria(matched);
      } catch (error) {
        if (active) {
          setGradesCriteria([]);
          toast.error(
            error?.response?.data?.message ||
              "حدث خطأ أثناء جلب توزيع الدرجات"
          );
        }
      } finally {
        if (active) {
          setGradesCriteriaLoading(false);
        }
      }
    };

    loadCriteria();

    return () => {
      active = false;
    };
  }, [subjectId, academicYearId, termId, gradeLevelId, yearTermIds]);

  const hasGradesCriteria = useMemo(() => {
    if (!subjectId || !academicYearId || gradesCriteriaLoading) {
      return null;
    }

    return gradesCriteria.length > 0;
  }, [subjectId, academicYearId, gradesCriteria, gradesCriteriaLoading]);

  const addQuestion = () => {
    append(createQuestion());
  };

  const onSubmit = async (formData) => {
    if (hasGradesCriteria !== true) {
      toast.error("يجب إضافة توزيع درجات للمادة قبل حفظ الاختبار");
      return;
    }

    if (!validateExamDates(formData.startDate, formData.endDate)) {
      toast.error("تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء");
      return;
    }

    const normalizedSubjectId = normalizeId(formData.subjectId);
    const normalizedSubjectOfferingId = normalizeId(formData.subjectOfferingId);
    const normalizedGradeLevelId = normalizeId(formData.gradeLevelId);
    const normalizedYearId = normalizeId(formData.academicYearId);
    const normalizedTermId = normalizeId(formData.termId);

    const normalizedClassIds = getArray(formData.classIds)
      .map(normalizeId)
      .filter(Boolean);

    const duration = Number(formData.duration);

    if (
      !normalizedYearId ||
      !normalizedTermId ||
      !normalizedGradeLevelId ||
      !normalizedSubjectId
    ) {
      toast.error("اختر السنة والترم والصف والمادة");
      return;
    }

    if (!normalizedSubjectOfferingId) {
      toast.error("المادة المحددة ليس لها عرض مادة مرتبط بنفس الصف والترم");
      return;
    }

    if (normalizedClassIds.length === 0) {
      toast.error("اختر فصلًا واحدًا على الأقل");
      return;
    }

    if (!Number.isFinite(duration) || duration < 1) {
      toast.error("مدة الاختبار يجب أن تكون دقيقة واحدة على الأقل");
      return;
    }

    const markValidation = marksError(formData.questions || []);
    if (markValidation) {
      toast.error(markValidation);
      return;
    }

    if (hasInvalidExamQuestions(formData.questions || [])) {
      toast.error("أكمل بيانات الأسئلة والإجابات الصحيحة");
      return;
    }

    setLoading(true);

    try {
      /*
       * الباك الحالي لـ CreateExamDto لا يقبل subjectId / academicYearId / termId.
       * الربط الأكاديمي يتم بالكامل من خلال SubjectOffering.
       */
      const payload = {
        subjectOfferingId: normalizedSubjectOfferingId,
        classIds: normalizedClassIds,
        examType: formData.examType,
        startDate: formData.startDate,
        endDate: formData.endDate,
        duration,
        questions: getArray(formData.questions).map(serializeQuestion),
      };

      const response = await editExam(payload, id);

      if (!response?.status) {
        toast.error(
          getErrorMessage(response, "حدث خطأ أثناء تعديل الاختبار")
        );
        return;
      }

      toast.success("تم تعديل الاختبار بنجاح");

      const updatedId = getResponseId(response);

      if (isTeacherMode) {
        navigate("/teacher/exams", { replace: true });
      } else {
        navigate(
          updatedId ? `/school/exams/${updatedId}` : `/school/exams/${id}`
        );
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "حدث خطأ أثناء تعديل الاختبار"
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    register,
    handleSubmit,
    errors,
    setValue,
    watch,
    fields,
    remove,
    addQuestion,
    loading,
    examLoading,
    initializing,
    gradesCriteriaLoading,
    hasGradesCriteria,
    subjectId,
    academicYearId,
    termId,
    canAddCriteria: criteriaPermissions.add,
    navigate,
    onSubmit,
  };
};
