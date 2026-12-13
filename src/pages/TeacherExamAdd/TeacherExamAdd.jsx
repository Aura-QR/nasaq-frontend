import QuestionMarksSummary from "@/components/ExamQuestions/QuestionMarksSummary";
import QuestionTypeFields from "@/components/ExamQuestions/QuestionTypeFields";
import { marksError, serializeQuestion } from "@/utils/examQuestions";
import useGradingSystem from "@/utils/hooks/useGradingSystem";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  IconButton,
  MenuItem,
  Paper,
  Radio,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  AddRounded,
  ArrowBackRounded,
  CalendarMonthRounded,
  CheckCircleRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  FactCheckRounded,
  MenuBookRounded,
  QuizRounded,
  RadioButtonCheckedRounded,
  SaveRounded,
  SchoolRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import {
  getClassesRaw,
  getMyTeacherClassesRaw,
} from "@/APIs/school/classes";
import { getEnrollmentsRaw } from "@/APIs/school/enrollments";
import { getGradesCriteriaRaw } from "@/APIs/school/gradesCriteria";
import { getMyTeacherLecturesRaw } from "@/APIs/school/lectures";
import { getSubjectOfferingByIdRaw } from "@/APIs/school/subjectOfferings";
import { getMyTeacherSubjectsRaw } from "@/APIs/school/subjects";
import { getMyTeacherProfileRaw } from "@/APIs/school/teachers";
import {
  addExam,
  editExam,
  fetchSingleExam,
} from "@/APIs/school/exams";
import {
  fetchTeacherAssignments,
} from "@/APIs/school/lectures";

import nasaqLogo from "../../images/wadq-logo.png";

const EXAM_TYPES = [
  { value: "quiz", label: "اختبار قصير" },
  { value: "assignment", label: "واجب" },
  { value: "activity", label: "نشاط" },
  { value: "final", label: "اختبار نهائي" },
];

const createQuestion = (source = {}) => ({
  localId:
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random()}`,
  question: source.question || "",
  type: source.type || "mcq", marks: source.marks ?? "", modelAnswer: source.modelAnswer || "",
  options: source.type === "true_false" ? ["صح", "خطأ"] : source.type === "essay" ? [] : Array.isArray(source.options)
    ? [...source.options.slice(0, 4), "", "", "", ""].slice(0, 4)
    : ["", "", "", ""],
  correctAnswer: source.correctAnswer || "",
});

const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }

  return String(value || "").trim();
};

const unwrapResponse = (response) => {
  let payload = response?.data ?? response;

  for (let index = 0; index < 5; index += 1) {
    if (
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      payload.data !== undefined
    ) {
      payload = payload.data;
      continue;
    }

    break;
  }

  return payload;
};

const extractCollection = (response, keys = []) => {
  const payload = unwrapResponse(response);

  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const candidates = [
    payload.docs,
    payload.items,
    payload.results,
    payload.records,
    payload.assignments,
    payload.teacherAssignments,
    payload.subjects,
    payload.classes,
    payload.data,
    ...keys.map((key) => payload?.[key]),
  ];

  return candidates.find(Array.isArray) || [];
};

// Teacher class lists often omit enrollment totals. Resolve them from the
// same enrollment endpoint used by school class management.
const getEnrollmentCount = (response) => {
  const raw = response?.data ?? response;
  const payload = unwrapResponse(response);
  const sources = [raw, raw?.data, payload];
  for (const source of sources) {
    for (const value of [
      source?.pagination?.total, source?.pagination?.totalDocs,
      source?.pagination?.totalItems, source?.meta?.total,
      source?.meta?.totalDocs, source?.total, source?.totalDocs,
      source?.totalItems,
    ]) {
      if (value !== undefined && value !== null && value !== "" && Number.isFinite(Number(value))) {
        return Number(value);
      }
    }
  }
  return extractCollection(response, ["enrollments", "students"]).length;
};

const enrichTeacherClasses = async (items) =>
  Promise.all(items.map(async (classEntity) => {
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
  }));

const extractEntity = (response) => {
  const payload = unwrapResponse(response);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return payload.teacher || payload.profile || payload;
};

const extractExamEntity = (response) => {
  const payload = unwrapResponse(response);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return payload.exam || payload;
};

const getExamOffering = (exam) => {
  const candidates = [
    exam?.subjectOffering,
    typeof exam?.subjectOfferingId === "object"
      ? exam.subjectOfferingId
      : null,
    typeof exam?.gradesCriteria?.subjectOfferingId === "object"
      ? exam.gradesCriteria.subjectOfferingId
      : null,
    exam?.gradesCriteria?.subjectOffering,
  ];

  return candidates.find(
    (value) => value && typeof value === "object"
  ) || null;
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const isFailedResponse = (response) =>
  typeof response === "string" ||
  response?.status === false ||
  Number(response?.statusCode) >= 400;

const getCriteriaWeightForType = (
  criteria,
  type
) => {
  if (!criteria) return 0;

  const fieldMap = {
    final: "final",
    assignment: "assignments",
    activity: "activities",
    quiz: "quizzes",
  };

  const field = fieldMap[type];

  return Number(
    field ? criteria?.[field] : 0
  ) || 0;
};

const getSubjectEntity = (offering) =>
  offering?.subjectId ||
  offering?.subject ||
  offering?.subjectEntity ||
  {};

const getOfferingLabel = (offering, index) => {
  const subject = getSubjectEntity(offering);
  const subjectName =
    subject?.subjectName ||
    subject?.name ||
    offering?.subjectName ||
    `مادة ${index + 1}`;
  const subjectCode =
    subject?.subjectCode ||
    subject?.code ||
    offering?.subjectCode ||
    "";
  const grade =
    offering?.gradeLevelId?.name ||
    offering?.gradeLevel?.name ||
    offering?.gradeName ||
    "";
  const term =
    offering?.termId?.name ||
    offering?.term?.name ||
    "";

  return [
    [subjectName, subjectCode].filter(Boolean).join(" - "),
    grade,
    term,
  ]
    .filter(Boolean)
    .join(" • ");
};

const getClassLabel = (classEntity, index) => {
  const name =
    classEntity?.name ||
    classEntity?.className ||
    classEntity?.roomNumber ||
    `فصل ${index + 1}`;
  const grade =
    classEntity?.gradeLevelId?.name ||
    classEntity?.gradeLevel?.name ||
    classEntity?.academicYear ||
    "";

  return [name, grade].filter(Boolean).join(" — ");
};

const getClassOfferingIds = (classEntity) => {
  const sources = [
    classEntity?.subjectOfferingId,
    classEntity?.subjectOffering,
    classEntity?.subjectOfferingIds,
    classEntity?.subjectOfferings,
    classEntity?.offerings,
  ];

  const subjectSources = Array.isArray(classEntity?.subjects)
    ? classEntity.subjects.flatMap((subject) => [
        subject?.subjectOfferingId,
        subject?.subjectOffering,
        subject?.offeringId,
        subject?.offering,
      ])
    : [];

  return [...sources, ...subjectSources]
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map(normalizeId)
    .filter(Boolean);
};

const getOfferingGradeId = (offering) =>
  normalizeId(
    offering?.gradeLevelId ||
      offering?.gradeLevel ||
      offering?.classLevelId
  );

const getClassGradeId = (classEntity) =>
  normalizeId(
    classEntity?.gradeLevelId ||
      classEntity?.gradeLevel ||
      classEntity?.classLevelId
  );

const collectOfferingCandidates = (items) => {
  const candidates = [];

  items.forEach((item) => {
    if (!item || typeof item !== "object") return;

    const direct = [
      item.subjectOfferingId,
      item.subjectOffering,
      item.offeringId,
      item.offering,
    ];

    direct.forEach((candidate) => {
      if (candidate) candidates.push(candidate);
    });

    [item.subjectOfferings, item.offerings, item.subjects].forEach((list) => {
      if (!Array.isArray(list)) return;

      list.forEach((entry) => {
        const nested =
          entry?.subjectOfferingId ||
          entry?.subjectOffering ||
          entry?.offeringId ||
          entry?.offering;

        if (nested) candidates.push(nested);
      });
    });
  });

  return candidates;
};

const SectionTitle = ({ icon, title, description, endContent }) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    alignItems={{ xs: "stretch", sm: "center" }}
    justifyContent="space-between"
    gap={1}
  >
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          color: "var(--color-gold-dark, #B78430)",
          backgroundColor: "var(--color-gold-soft, #FBF0D8)",
          borderRadius: "12px",
          "& svg": { fontSize: 21 },
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography
          sx={{
            color: "var(--color-navy-deep, #122F4D)",
            fontSize: "14px",
            fontWeight: 900,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{
            mt: 0.15,
            color: "var(--color-muted, #708198)",
            fontSize: "9.5px",
          }}
        >
          {description}
        </Typography>
      </Box>
    </Stack>

    {endContent}
  </Stack>
);

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: 46,
    borderRadius: "12px",
    backgroundColor: "#fff",
  },
  "& .MuiInputLabel-root": {
    fontSize: "12px",
  },
  "& .MuiInputBase-input": {
    fontSize: "12px",
  },
};

const TeacherExamAdd = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingExam, setLoadingExam] = useState(Boolean(id));
  const [loadedExamId, setLoadedExamId] = useState("");
  const [makeupOriginal, setMakeupOriginal] = useState(null);
  const isMakeupEdit = isEdit && Boolean(makeupOriginal);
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
  const gradingSystem = useGradingSystem();
  const ministry = gradingSystem === "ministry";
  const [examMaxGrade, setExamMaxGrade] = useState(10);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [duration, setDuration] = useState(30);
  const [loadedGrade, setLoadedGrade] = useState(null);
  const [questions, setQuestions] = useState([createQuestion()]);
  const [validationErrors, setValidationErrors] = useState({});

  const [
    criteriaLoading,
    setCriteriaLoading,
  ] = useState(false);

  const [
    selectedCriteria,
    setSelectedCriteria,
  ] = useState(null);

  const [
    criteriaChecked,
    setCriteriaChecked,
  ] = useState(false);

  const [
    criteriaError,
    setCriteriaError,
  ] = useState("");

  const loadOptions = useCallback(async () => {
    setLoadingOptions(true);
    setOptionsError("");

    try {
      const [profileResult, classesResult, subjectsResult, schoolClassesResult, lecturesResult] =
        await Promise.allSettled([
          getMyTeacherProfileRaw(),
          getMyTeacherClassesRaw(),
          getMyTeacherSubjectsRaw(),
          getClassesRaw({ page: 1, limit: 1000 }),
          getMyTeacherLecturesRaw(),
        ]);

      if (lecturesResult.status === "fulfilled") {
        const map = new Map();
        extractCollection(lecturesResult.value, ["lectures"]).forEach((lecture) => {
          const offeringId = normalizeId(lecture?.subjectOfferingId);
          const classId = normalizeId(lecture?.classId);
          if (!offeringId || !classId) return;
          if (!map.has(offeringId)) map.set(offeringId, new Set());
          map.get(offeringId).add(classId);
        });
        setLectureClasses(map.size ? map : null);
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
        const assignmentResponse =
          await fetchTeacherAssignments(
            {
              ...(teacherId
                ? { teacherId }
                : {}),
              page: 1,
              limit: 500,
            },
            { force: true }
          );

        if (isFailedResponse(assignmentResponse)) {
          assignments = [];
        } else {
          assignments = extractCollection(
            assignmentResponse,
            [
              "assignments",
              "teacherAssignments",
            ]
          );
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
          const id = normalizeId(candidate);
          if (id) hydrated.push(candidate);
          return;
        }

        const id = normalizeId(candidate);
        if (id) pendingIds.push(id);
      });

      const uniquePendingIds = [...new Set(pendingIds)].filter(
        (id) => !hydrated.some((item) => normalizeId(item) === id)
      );

      if (uniquePendingIds.length) {
        const responses = await Promise.allSettled(
          uniquePendingIds.map((id) => getSubjectOfferingByIdRaw(id))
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
            .filter(([id]) => Boolean(id))
        ).values()
      );

      // An assignment with classId=null means all classes in its grade.
      // Teacher-specific class lists may omit these classes, so resolve them
      // from the school's actual class records rather than guessed identifiers.
      const schoolClasses = schoolClassesResult.status === "fulfilled"
        ? extractCollection(schoolClassesResult.value, ["classes"])
        : [];
      const allowedClassIds = new Set();
      const allGrades = new Set();
      assignments.forEach((assignment) => {
        const offering = assignment?.subjectOfferingId || assignment?.subjectOffering;
        const gradeId = getOfferingGradeId(offering);
        const assignedClassId = normalizeId(assignment?.classId);
        if (assignedClassId) allowedClassIds.add(assignedClassId);
        else if (gradeId) allGrades.add(gradeId);
      });
      const eligibleSchoolClasses = schoolClasses.filter((item) =>
        allowedClassIds.has(normalizeId(item)) ||
        allGrades.has(getClassGradeId(item))
      );
      const classMap = new Map();
      [...myClasses, ...eligibleSchoolClasses].forEach((item) => {
        const classId = normalizeId(item);
        if (classId) classMap.set(classId, { ...(classMap.get(classId) || {}), ...item });
      });
      setClasses(await enrichTeacherClasses([...classMap.values()]));
      setOfferings(uniqueOfferings);

      if (!uniqueOfferings.length) {
        setOptionsError(
          "لا توجد مادة دراسية مرتبطة بحسابك كـ Subject Offering. راجع تعيينات المعلم من الإدارة."
        );
      }
    } catch (error) {
      setClasses([]);
      setOfferings([]);
      setOptionsError(
        getErrorMessage(error, "تعذر تحميل مواد وفصول المعلم")
      );
    } finally {
      setLoadingOptions(false);
    }
  }, []);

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
          ? exam.classes.filter(
              (item) => item && typeof item === "object"
            )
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
        setMakeupOriginal(exam?.originalExam || (exam?.originalExamId || exam?.isMakeup ? { title: exam?.originalTitle || "الاختبار الأصلي" } : null));
        setStartDate(
          exam?.startDate
            ? String(exam.startDate).slice(0, 10)
            : ""
        );
        setEndDate(
          exam?.endDate
            ? String(exam.endDate).slice(0, 10)
            : ""
        );
        setDuration(Number(exam?.duration || 30));

        const nextQuestions = Array.isArray(exam?.questions)
          ? exam.questions.map((question) => createQuestion(question))
          : [];

        setQuestions(
          nextQuestions.length
            ? nextQuestions
            : [createQuestion()]
        );
        setValidationErrors({});
        setLoadedExamId(id);
      } catch (error) {
        if (!active) return;
        toast.error(
          getErrorMessage(error, "تعذر تحميل بيانات الاختبار")
        );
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
  }, [
    id,
    isEdit,
    loadingOptions,
    loadedExamId,
  ]);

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
        const response =
          await getGradesCriteriaRaw({
            subjectOfferingId,
            page: 1,
            limit: 100,
          });

        if (!active) return;

        const rows =
          extractCollection(
            response,
            [
              "gradesCriteria",
              "criteria",
            ]
          );

        setSelectedCriteria(
          rows[0] || null
        );

        setCriteriaChecked(true);
      } catch (error) {
        if (!active) return;

        setSelectedCriteria(null);
        setCriteriaChecked(false);
        setCriteriaError(
          getErrorMessage(
            error,
            "تعذر التحقق من توزيع درجات المادة"
          )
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

  const hasGradesCriteria =
    Boolean(selectedCriteria);

  const enabledExamTypes =
    useMemo(
      () => ministry ? new Set(EXAM_TYPES.filter(type => type.value !== "final" || ["final_exam"].includes(selectedOffering?.assessmentType ?? selectedOffering?.subjectId?.assessmentType ?? selectedOffering?.subject?.assessmentType)).map(type => type.value)) :
        new Set(
          EXAM_TYPES
            .filter(
              (type) =>
                getCriteriaWeightForType(
                  selectedCriteria,
                  type.value
                ) > 0
            )
            .map(
              (type) => type.value
            )
        ),
      [ministry, selectedOffering, selectedCriteria]
    );

  const availableClasses = useMemo(() => {
    if (!subjectOfferingId) return classes;

    // Two subjects can share a name (التربية الإسلامية for ثاني and for
    // خامس are separate offerings). Offering a class from the timetable only
    // under the offering actually taught there stops the server's
    // «ليس لديك صلاحية لإنشاء اختبار للفصول» before it happens.
    if (lectureClasses) {
      const taught = lectureClasses.get(subjectOfferingId);
      return taught ? classes.filter((c) => taught.has(normalizeId(c))) : [];
    }

    const offeringGradeId = getOfferingGradeId(selectedOffering);

    const matched = classes.filter((classEntity) => {
      const linkedOfferingIds = getClassOfferingIds(classEntity);
      if (linkedOfferingIds.length) {
        return linkedOfferingIds.includes(subjectOfferingId);
      }

      const classGradeId = getClassGradeId(classEntity);
      if (offeringGradeId && classGradeId) {
        return offeringGradeId === classGradeId;
      }

      return true;
    });

    return matched;
  }, [classes, selectedOffering, subjectOfferingId, lectureClasses]);

  useEffect(() => {
    if (isMakeupEdit) return;
    const allowedIds = new Set(availableClasses.map(normalizeId));
    setClassIds((previous) => previous.filter((id) => allowedIds.has(id)));
  }, [availableClasses, isMakeupEdit]);

  // Ministry: switching to a continuous subject drops a «نهائي» already chosen.
  useEffect(() => {
    if (ministry && !isEdit && examType === "final" && !enabledExamTypes.has("final")) {
      setExamType("quiz");
      setExamMaxGrade(10);
    }
  }, [ministry, isEdit, examType, enabledExamTypes]);

  useEffect(() => {
    if (
      isMakeupEdit ||
      !criteriaChecked ||
      !selectedCriteria ||
      !examType
    ) {
      return;
    }

    if (!enabledExamTypes.has(examType)) {
      setExamType("");
    }
  }, [
    isMakeupEdit,
    criteriaChecked,
    selectedCriteria,
    enabledExamTypes,
    examType,
  ]);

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
        ? previous.filter((id) => id !== classId)
        : [...previous, classId]
    );
  };

  const validate = () => {
    const errors = {};

    if (!isMakeupEdit) {
    if (!subjectOfferingId) {
      errors.subjectOfferingId = "اختر المادة الدراسية";
    } else if (
      !ministry && criteriaChecked &&
      !hasGradesCriteria
    ) {
      errors.subjectOfferingId =
        "لا يوجد توزيع درجات لهذه المادة";
    }

    if (
      !ministry && criteriaChecked &&
      hasGradesCriteria &&
      examType &&
      !enabledExamTypes.has(examType)
    ) {
      errors.examType =
        "نوع الاختبار غير مفعّل في توزيع درجات المادة";
    }

    if (examType === "final" ? !availableClasses.length : !classIds.length) {
      errors.classIds = "لا توجد فصول متاحة لهذه المادة";
    }

    if (!examType) {
      errors.examType = "اختر نوع الاختبار";
    }

    }

    if (!startDate) errors.startDate = "حدد تاريخ البداية";
    if (!endDate) errors.endDate = "حدد تاريخ النهاية";

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      errors.endDate = "تاريخ النهاية يجب ألا يسبق تاريخ البداية";
    }

    const numericDuration = Number(duration);
    if (!Number.isFinite(numericDuration) || numericDuration < 1) {
      errors.duration = "مدة الاختبار يجب أن تكون دقيقة واحدة على الأقل";
    }

    const questionErrors = questions.map((question) => {
      const item = {};
      const cleanOptions = question.options.map((option) => option.trim());

      if (!question.question.trim()) {
        item.question = "اكتب نص السؤال";
      }

      if (question.type === "essay") return item;
      if (cleanOptions.some((option) => !option)) {
        item.options = "أكمل الاختيارات الأربعة";
      } else if (new Set(cleanOptions).size !== cleanOptions.length) {
        item.options = "لا يمكن تكرار نفس الاختيار";
      }

      if (!question.correctAnswer.trim()) {
        item.correctAnswer = "حدد الإجابة الصحيحة";
      } else if (!cleanOptions.includes(question.correctAnswer.trim())) {
        item.correctAnswer = "الإجابة الصحيحة يجب أن تكون أحد الاختيارات";
      }

      return item;
    });

    if (questionErrors.some((item) => Object.keys(item).length)) {
      errors.questions = questionErrors;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving || (isEdit && loadedExamId !== id)) return;

    if (!isMakeupEdit && ministry && examType === "final" && !enabledExamTypes.has("final")) { toast.error("هذه المادة تقويم مستمر أو لم يُحدَّد لها نوع تقويم ختامي"); return; }
    if (!isMakeupEdit && ministry && (!Number.isFinite(Number(examMaxGrade)) || Number(examMaxGrade) < 1 || Number(examMaxGrade) > 100)) { toast.error("الدرجة العظمى للاختبار يجب أن تكون بين 1 و100"); return; }
    if (!validate()) {
      toast.error("راجع البيانات المطلوبة قبل الحفظ");
      return;
    }

    if (
      !isMakeupEdit && !ministry && criteriaChecked &&
      !hasGradesCriteria
    ) {
      toast.error(
        "لا يوجد توزيع درجات لهذه المادة. يجب على إدارة المدرسة تحديد توزيع الدرجات قبل إنشاء الامتحانات."
      );
      return;
    }

    const markValidation = marksError(questions);
    if (markValidation) { toast.error(markValidation); return; }
    const payload = {
      ...(!isMakeupEdit ? {
        subjectOfferingId,
        classIds: examType === "final" ? availableClasses.slice(0, 1).map(normalizeId) : classIds,
        examType,
      } : {}),
      startDate,
      endDate,
      duration: Number(duration),
      ...(!isMakeupEdit && ministry && !isEdit ? { grade: Number(examMaxGrade) } : {}),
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
                (isEdit
                  ? "تعذر تعديل الاختبار"
                  : "تعذر إنشاء الاختبار")
        );
        return;
      }

      toast.success(
        isEdit
          ? "تم تعديل الاختبار بنجاح"
          : "تم إنشاء الاختبار بنجاح"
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
    () =>
      questions.filter(
        (question) =>
          question.question.trim() &&
          (question.type === "essay" || (question.options.every((option) => option.trim()) && question.correctAnswer.trim()))
      ).length,
    [questions]
  );

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      dir="rtl"
      sx={{
        minHeight: "100vh",
        backgroundColor: "#fff",
        color: "var(--color-navy-deep, #122F4D)",
        py: { xs: 2, sm: 2.5, md: 3.5 },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "1680px",
          mx: "auto",
          px: { xs: 2, sm: 3, md: 4, lg: 5 },
        }}
      >
        {makeupOriginal && <Typography sx={{mb: 2}} fontWeight={700}>اختبار بديل لـ: {makeupOriginal.title || makeupOriginal.startDate || "الاختبار الأصلي"}</Typography>}
        <Paper
          elevation={0}
          sx={{
            position: "relative",
            overflow: "hidden",
            p: { xs: 2.2, md: 3 },
            borderRadius: "24px",
            color: "white",
            background:
              "linear-gradient(120deg, #173B5E 0%, #244F78 55%, #2C5C87 100%)",
            boxShadow: "0 18px 45px rgba(18,47,77,.18)",
            "&::after": {
              content: '""',
              position: "absolute",
              width: 320,
              height: 320,
              left: -80,
              top: -120,
              border: "1px solid rgba(255,255,255,.08)",
              borderRadius: "50%",
            },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.5}
            sx={{ position: "relative", zIndex: 1 }}
          >
            <Stack direction="row" alignItems="center" spacing={1.6}>
              <Box
                sx={{
                  width: { xs: 52, md: 60 },
                  height: { xs: 52, md: 60 },
                  p: 0.8,
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  backgroundColor: "#fff",
                  borderRadius: "16px",
                  boxShadow: "0 8px 20px rgba(0,0,0,.12)",
                }}
              >
                <Box
                  component="img"
                  src={nasaqLogo}
                  alt="نسق"
                  sx={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              </Box>

              <Box>
                <Chip
                  icon={<QuizRounded />}
                  label="بوابة المعلم"
                  size="small"
                  sx={{
                    mb: 0.8,
                    height: 27,
                    color: "#F2D792",
                    backgroundColor: "rgba(242,215,146,.12)",
                    border: "1px solid rgba(242,215,146,.22)",
                    fontSize: "12px",
                    fontWeight: 800,
                    "& .MuiChip-icon": { color: "inherit", fontSize: 16 },
                  }}
                />
                <Typography
                  sx={{
                    fontSize: { xs: "24px", md: "32px" },
                    fontWeight: 900,
                    lineHeight: 1.2,
                  }}
                >
                  {isEdit ? "تعديل الاختبار" : "إنشاء اختبار جديد"}
                </Typography>
                <Typography
                  sx={{
                    mt: 0.5,
                    color: "rgba(255,255,255,.80)",
                    fontSize: { xs: "12.5px", md: "14px" },
                  }}
                >
                  {isEdit
                    ? "عدّل بيانات الاختبار والفصول والأسئلة ثم احفظ التغييرات."
                    : "حدد المادة والفصول ثم أضف الأسئلة والإجابات الصحيحة."}
                </Typography>
              </Box>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
              <Button
                type="button"
                onClick={() => navigate("/teacher/exams")}
                variant="outlined"
                startIcon={<ArrowBackRounded />}
                sx={{
                  minHeight: 44,
                  px: 2,
                  borderColor: "rgba(255,255,255,.28)",
                  color: "white",
                  borderRadius: "12px",
                  fontSize: "10px",
                  fontWeight: 800,
                  textTransform: "none",
                  "&:hover": {
                    borderColor: "rgba(255,255,255,.5)",
                    backgroundColor: "rgba(255,255,255,.08)",
                  },
                  "& .MuiButton-startIcon": {
                    marginLeft: "6px",
                    marginRight: 0,
                  },
                }}
              >
                اختباراتي
              </Button>

              <Button
                type="submit"
                disabled={
                  saving ||
                  loadingOptions ||
                  loadingExam ||
                  (isEdit && loadedExamId !== id) ||
                  (!isMakeupEdit && (criteriaLoading ||
                    !offerings.length ||
                    (!ministry && criteriaChecked && !hasGradesCriteria)))
                }
                variant="contained"
                startIcon={
                  saving ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <SaveRounded />
                  )
                }
                sx={{
                  minHeight: 42,
                  px: 2.1,
                  borderRadius: "12px",
                  color: "var(--color-navy-deep, #122F4D)",
                  backgroundColor: "#F2D792",
                  boxShadow: "none",
                  fontSize: "10px",
                  fontWeight: 900,
                  textTransform: "none",
                  "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
                  "& .MuiButton-startIcon": {
                    marginLeft: "6px",
                    marginRight: 0,
                  },
                }}
              >
                {saving
                  ? isEdit
                    ? "جارٍ حفظ التعديلات"
                    : "جارٍ إنشاء الاختبار"
                  : isEdit
                  ? "حفظ التعديلات"
                  : "حفظ الاختبار"}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {optionsError && (
          <Alert
            severity="warning"
            action={
              <Button type="button" size="small" onClick={loadOptions}>
                إعادة المحاولة
              </Button>
            }
            sx={{ mt: 1.4, borderRadius: "14px" }}
          >
            {optionsError}
          </Alert>
        )}

        {isEdit && loadingExam && (
          <Alert severity="info" sx={{ mt: 1.4, borderRadius: "14px" }}>
            جاري تحميل بيانات الاختبار...
          </Alert>
        )}

        <Box
          sx={{
            mt: 1.4,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.05fr) minmax(0, 1.65fr)" },
            gap: 1.3,
            alignItems: "start",
          }}
        >
          <Stack spacing={1.3} sx={{ position: { lg: "sticky" }, top: 16 }}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 1.5, md: 1.8 },
                border: "1px solid rgba(36,74,112,.09)",
                borderRadius: "18px",
                boxShadow: "0 12px 28px rgba(18,47,77,.05)",
              }}
            >
              <SectionTitle
                icon={<FactCheckRounded />}
                title="بيانات الاختبار"
                description="البيانات الأساسية وموعد إتاحة الاختبار."
              />

              <Divider sx={{ my: 1.5, borderColor: "rgba(36,74,112,.07)" }} />

              {loadingOptions ? (
                <Box sx={{ minHeight: 210, display: "grid", placeItems: "center" }}>
                  <Stack alignItems="center" spacing={1}>
                    <CircularProgress size={26} sx={{ color: "#B78430" }} />
                    <Typography sx={{ color: "#708198", fontSize: "10px" }}>
                      جارٍ تحميل المواد والفصول...
                    </Typography>
                  </Stack>
                </Box>
              ) : (
                <Stack spacing={1.2}>
                  {isMakeupEdit && <Alert severity="info">المادة والفصول والنوع والدرجة موروثة من الاختبار الأصلي ولا يمكن تعديلها.</Alert>}
                  <TextField
                    select
                    label="المادة الدراسية"
                    disabled={isMakeupEdit}
                    value={subjectOfferingId}
                    onChange={(event) => {
                      setSubjectOfferingId(event.target.value);
                      setValidationErrors((previous) => ({
                        ...previous,
                        subjectOfferingId: undefined,
                      }));
                    }}
                    error={Boolean(validationErrors.subjectOfferingId)}
                    helperText={validationErrors.subjectOfferingId}
                    sx={fieldSx}
                  >
                    <MenuItem value="" disabled>
                      اختر المادة
                    </MenuItem>
                    {offerings.map((offering, index) => (
                      <MenuItem key={normalizeId(offering)} value={normalizeId(offering)}>
                        {getOfferingLabel(offering, index)}
                        {(() => {
                          // Name the classes, so two subjects with one name can be told apart.
                          const taught = lectureClasses?.get(normalizeId(offering));
                          if (!taught?.size) return null;
                          const names = classes
                            .filter((c) => taught.has(normalizeId(c)))
                            .map((c, i) => getClassLabel(c, i));
                          return names.length ? ` (${names.join("، ")})` : null;
                        })()}
                      </MenuItem>
                    ))}
                  </TextField>

                  {ministry && !isEdit && <TextField fullWidth size="small" type="number" label="الدرجة العظمى للاختبار" value={examMaxGrade} inputProps={{min:1,max:100}} onChange={e=>setExamMaxGrade(e.target.value)} helperText={examType === "final" ? "النهائي افتراضيًا من 40" : "الافتراضي للاختبارات الأخرى 10"} />}
                  {!isMakeupEdit && subjectOfferingId && !ministry &&
                    criteriaLoading && (
                    <Alert
                      severity="info"
                      sx={{
                        borderRadius: "12px",
                        fontSize: "9.5px",
                      }}
                    >
                      جارٍ التحقق من توزيع درجات المادة...
                    </Alert>
                  )}

                  {!isMakeupEdit && subjectOfferingId &&
                    !criteriaLoading &&
                    !ministry && criteriaChecked &&
                    !hasGradesCriteria && (
                    <Alert
                      severity="warning"
                      sx={{
                        borderRadius: "12px",
                        fontSize: "9.5px",
                      }}
                    >
                      لا يوجد توزيع درجات لهذه المادة. يجب على إدارة المدرسة تحديد توزيع الدرجات قبل إنشاء الامتحانات.
                    </Alert>
                  )}

                  {!isMakeupEdit && subjectOfferingId &&
                    !criteriaLoading &&
                    criteriaError && (
                    <Alert
                      severity="warning"
                      sx={{
                        borderRadius: "12px",
                        fontSize: "9.5px",
                      }}
                    >
                      {criteriaError}
                    </Alert>
                  )}

                  <TextField
                    select
                    label="نوع الاختبار"
                    disabled={isMakeupEdit}
                    value={examType}
                    onChange={(event) => { setExamType(event.target.value); if(ministry && !isEdit) setExamMaxGrade(event.target.value === "final" ? 40 : 10); }}
                    error={Boolean(validationErrors.examType)}
                    helperText={validationErrors.examType}
                    sx={fieldSx}
                  >
                    {EXAM_TYPES.map((type) => {
                      // Ministry: «نهائي» only on a final-exam subject, as on mobile and the server.
                      if (ministry && !isEdit && type.value === "final" && !enabledExamTypes.has("final")) return null;
                      const disabled =
                        criteriaChecked &&
                        hasGradesCriteria &&
                        !enabledExamTypes.has(
                          type.value
                        );

                      return (
                        <MenuItem
                          key={type.value}
                          value={type.value}
                          disabled={disabled}
                        >
                          {type.label}
                          {disabled
                            ? " — غير مفعّل"
                            : ""}
                        </MenuItem>
                      );
                    })}
                  </TextField>

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      gap: 1,
                    }}
                  >
                    <TextField
                      type="date"
                      label="تاريخ البداية"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                      error={Boolean(validationErrors.startDate)}
                      helperText={validationErrors.startDate}
                      InputLabelProps={{ shrink: true }}
                      sx={fieldSx}
                    />

                    <TextField
                      type="date"
                      label="تاريخ النهاية"
                      value={endDate}
                      onChange={(event) => setEndDate(event.target.value)}
                      error={Boolean(validationErrors.endDate)}
                      helperText={validationErrors.endDate}
                      InputLabelProps={{ shrink: true }}
                      sx={fieldSx}
                    />
                  </Box>

                  <TextField
                    type="number"
                    label="مدة الاختبار بالدقائق"
                    value={duration}
                    onChange={(event) => setDuration(event.target.value)}
                    error={Boolean(validationErrors.duration)}
                    helperText={validationErrors.duration}
                    inputProps={{ min: 1, step: 1 }}
                    sx={fieldSx}
                  />
                </Stack>
              )}
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: { xs: 1.5, md: 1.8 },
                border: "1px solid rgba(36,74,112,.09)",
                borderRadius: "18px",
                boxShadow: "0 12px 28px rgba(18,47,77,.05)",
              }}
            >
              {examType === "final" ? (
                <Alert severity="info" sx={{ borderRadius: "12px" }}>
                  يُطبَّق الاختبار النهائي على جميع فصول الصف في هذه المادة.
                </Alert>
              ) : <>
              <SectionTitle
                icon={<SchoolRounded />}
                title="الفصول المستهدفة"
                description={isMakeupEdit ? "الفصول موروثة من الاختبار الأصلي ولا يمكن تعديلها." : "حدد الفصول التي سيظهر لها الاختبار."}
                endContent={
                  <Chip
                    label={`${classIds.length} محدد`}
                    size="small"
                    sx={{ fontSize: "9px", fontWeight: 800 }}
                  />
                }
              />

              <Divider sx={{ my: 1.4, borderColor: "rgba(36,74,112,.07)" }} />

              {!subjectOfferingId ? (
                <Typography
                  sx={{ py: 2, color: "#708198", fontSize: "10px", textAlign: "center" }}
                >
                  اختر المادة أولًا لعرض الفصول المتاحة.
                </Typography>
              ) : !availableClasses.length ? (
                <Alert severity="info" sx={{ borderRadius: "12px" }}>
                  لا توجد لك حصص لهذه المادة في الجدول الدراسي، لذا لا يمكن إنشاء اختبار لها. إن كان اسم المادة مكررًا فاختر المادة الأخرى بالاسم نفسه، أو راجع الإدارة لإضافة الحصص.
                </Alert>
              ) : (
                <FormControl error={Boolean(validationErrors.classIds)} fullWidth>
                  <Stack spacing={0.7}>
                    {availableClasses.map((classEntity, index) => {
                      const classId = normalizeId(classEntity);
                      const checked = classIds.includes(classId);

                      return (
                        <Paper
                          key={classId || index}
                          elevation={0}
                          onClick={() => toggleClass(classId)}
                          sx={{
                            px: 1.1,
                            py: 0.65,
                            cursor: isMakeupEdit ? "default" : "pointer",
                            border: checked
                              ? "1px solid rgba(183,132,48,.4)"
                              : "1px solid rgba(36,74,112,.08)",
                            borderRadius: "12px",
                            backgroundColor: checked ? "#FBF0D8" : "#fff",
                          }}
                        >
                          <FormControlLabel
                            onClick={(event) => event.stopPropagation()}
                            control={
                              <Checkbox
                                checked={checked}
                                disabled={isMakeupEdit}
                                onChange={() => toggleClass(classId)}
                                sx={{
                                  color: "#B78430",
                                  "&.Mui-checked": { color: "#B78430" },
                                }}
                              />
                            }
                            label={
                              <Box>
                                <Typography sx={{ fontSize: "11px", fontWeight: 800 }}>
                                  {getClassLabel(classEntity, index)}
                                </Typography>
                                <Typography sx={{ color: "#708198", fontSize: "9px" }}>
                                  {classEntity?.studentsCount ??
                                    classEntity?.studentCount ??
                                    (Array.isArray(classEntity?.students)
                                      ? classEntity.students.length : null) ??
                                    "غير متاح"}{" "}
                                  {classEntity?.studentsCount == null &&
                                  classEntity?.studentCount == null &&
                                  !Array.isArray(classEntity?.students) ? "" : "طالب"}
                                </Typography>
                              </Box>
                            }
                            sx={{ m: 0, width: "100%" }}
                          />
                        </Paper>
                      );
                    })}
                  </Stack>
                  {validationErrors.classIds && (
                    <FormHelperText>{validationErrors.classIds}</FormHelperText>
                  )}
                </FormControl>
              )}
              </>}
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                color: "white",
                borderRadius: "18px",
                background: "linear-gradient(135deg, #173B5E, #2C5C87)",
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography sx={{ color: "#F2D792", fontSize: "10px", fontWeight: 900 }}>
                    ملخص الاختبار
                  </Typography>
                  <Typography sx={{ mt: 0.4, fontSize: "23px", fontWeight: 900 }}>
                    {completedQuestions} / {questions.length}
                  </Typography>
                  <Typography sx={{ color: "rgba(255,255,255,.68)", fontSize: "9px" }}>
                    أسئلة مكتملة من إجمالي الأسئلة
                  </Typography>
                </Box>
                <CheckCircleRounded sx={{ color: "#F2D792", fontSize: 36 }} />
              </Stack>
            </Paper>
          </Stack>

          <Paper
            elevation={0}
            sx={{
              p: { xs: 1.5, md: 1.8 },
              border: "1px solid rgba(36,74,112,.09)",
              borderRadius: "18px",
              boxShadow: "0 12px 28px rgba(18,47,77,.05)",
            }}
          >
            <SectionTitle
              icon={<MenuBookRounded />}
              title="أسئلة الاختبار"
              description="أضف السؤال والاختيارات وحدد الإجابة الصحيحة."
              endContent={
                <Button
                  type="button"
                  onClick={addQuestionCard}
                  variant="outlined"
                  startIcon={<AddRounded />}
                  sx={{
                    minHeight: 38,
                    borderRadius: "10px",
                    color: "#244A70",
                    borderColor: "rgba(36,74,112,.25)",
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "none",
                    "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
                  }}
                >
                  إضافة سؤال
                </Button>
              }
            />

            <Divider sx={{ my: 1.5, borderColor: "rgba(36,74,112,.07)" }} />

            {validationErrors.questions && (
              <Alert severity="error" sx={{ mb: 1.2, borderRadius: "12px" }}>
                بعض الأسئلة غير مكتملة. راجع نص السؤال والاختيارات والإجابة الصحيحة.
              </Alert>
            )}

            <Stack spacing={1.2}>
              {questions.map((question, questionIndex) => {
                const questionError = validationErrors.questions?.[questionIndex] || {};

                return (
                  <Paper
                    key={question.localId}
                    elevation={0}
                    sx={{
                      overflow: "hidden",
                      border: Object.keys(questionError).length
                        ? "1px solid rgba(211,47,47,.32)"
                        : "1px solid rgba(36,74,112,.09)",
                      borderRadius: "16px",
                    }}
                  >
                    <Box
                      sx={{
                        height: 4,
                        backgroundColor: Object.keys(questionError).length
                          ? "#D32F2F"
                          : "#244A70",
                      }}
                    />

                    <Box sx={{ p: { xs: 1.2, md: 1.5 } }}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                      >
                        <Stack direction="row" alignItems="center" spacing={0.8}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              display: "grid",
                              placeItems: "center",
                              color: "#fff",
                              backgroundColor: "#244A70",
                              borderRadius: "10px",
                              fontSize: "11px",
                              fontWeight: 900,
                            }}
                          >
                            {questionIndex + 1}
                          </Box>
                          <Box>
                            <Typography sx={{ fontSize: "12px", fontWeight: 900 }}>
                              السؤال {questionIndex + 1}
                            </Typography>
                            <Typography sx={{ color: "#708198", fontSize: "9px" }}>
                              اختر الإجابة الصحيحة من الدائرة بجوار الاختيار.
                            </Typography>
                          </Box>
                        </Stack>

                        <Stack direction="row" spacing={0.3}>
                          <Tooltip title="نسخ السؤال">
                            <IconButton
                              type="button"
                              onClick={() => duplicateQuestion(questionIndex)}
                              size="small"
                              sx={{ color: "#244A70" }}
                            >
                              <ContentCopyRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="حذف السؤال">
                            <IconButton
                              type="button"
                              onClick={() => removeQuestion(questionIndex)}
                              size="small"
                              sx={{ color: "#C94848" }}
                            >
                              <DeleteOutlineRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Stack>

                      <TextField
                        multiline
                        minRows={2}
                        fullWidth
                        label="نص السؤال"
                        value={question.question}
                        onChange={(event) =>
                          updateQuestion(questionIndex, { question: event.target.value })
                        }
                        error={Boolean(questionError.question)}
                        helperText={questionError.question}
                        sx={{ ...fieldSx, mt: 1.2 }}
                      />

                      <QuestionTypeFields question={question} onChange={patch => updateQuestion(questionIndex, patch)} />
                      {(question.type || "mcq") === "mcq" && <Box
                        sx={{
                          mt: 1.1,
                          display: "grid",
                          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                          gap: 0.9,
                        }}
                      >
                        {question.options.map((option, optionIndex) => {
                          const checked =
                            Boolean(option.trim()) &&
                            question.correctAnswer === option;

                          return (
                            <Stack
                              key={`${question.localId}-option-${optionIndex}`}
                              direction="row"
                              alignItems="center"
                              spacing={0.2}
                            >
                              <Radio
                                checked={checked}
                                disabled={!option.trim()}
                                onChange={() =>
                                  updateQuestion(questionIndex, {
                                    correctAnswer: option,
                                  })
                                }
                                sx={{
                                  color: "#B78430",
                                  "&.Mui-checked": { color: "#B78430" },
                                }}
                              />
                              <TextField
                                fullWidth
                                label={`الاختيار ${optionIndex + 1}`}
                                value={option}
                                onChange={(event) =>
                                  updateOption(questionIndex, optionIndex, event.target.value)
                                }
                                sx={fieldSx}
                              />
                            </Stack>
                          );
                        })}
                      </Box>}

                      {(questionError.options || questionError.correctAnswer) && (
                        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.8 }}>
                          <WarningAmberRounded sx={{ color: "#D32F2F", fontSize: 16 }} />
                          <Typography sx={{ color: "#D32F2F", fontSize: "9.5px" }}>
                            {questionError.options || questionError.correctAnswer}
                          </Typography>
                        </Stack>
                      )}

                      {question.correctAnswer && !questionError.correctAnswer && (
                        <Chip
                          icon={<RadioButtonCheckedRounded />}
                          label={`الإجابة الصحيحة: ${question.correctAnswer}`}
                          size="small"
                          sx={{
                            mt: 1,
                            color: "#237449",
                            backgroundColor: "rgba(116,201,154,.14)",
                            fontSize: "9px",
                            fontWeight: 800,
                            "& .MuiChip-icon": { color: "inherit", fontSize: 15 },
                          }}
                        />
                      )}
                    </Box>
                  </Paper>
                );
              })}
            </Stack>

            <QuestionMarksSummary questions={questions} grade={isEdit ? loadedGrade : ministry ? examMaxGrade : selectedCriteria?.grade} onChange={setQuestions} />
            <Button
              type="button"
              onClick={addQuestionCard}
              fullWidth
              variant="outlined"
              startIcon={<AddRounded />}
              sx={{
                mt: 1.3,
                minHeight: 46,
                borderStyle: "dashed",
                borderRadius: "12px",
                color: "#B78430",
                borderColor: "rgba(183,132,48,.38)",
                backgroundColor: "rgba(251,240,216,.28)",
                fontSize: "10px",
                fontWeight: 900,
                textTransform: "none",
                "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
              }}
            >
              إضافة سؤال آخر
            </Button>
          </Paper>
        </Box>

        <Paper
          elevation={0}
          sx={{
            mt: 1.3,
            p: 1.2,
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
            gap: 1,
            border: "1px solid rgba(36,74,112,.09)",
            borderRadius: "16px",
            boxShadow: "0 10px 24px rgba(18,47,77,.04)",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={0.8}>
            <CalendarMonthRounded sx={{ color: "#B78430" }} />
            <Box>
              <Typography sx={{ fontSize: "11px", fontWeight: 900 }}>
                راجع بيانات الاختبار قبل الحفظ
              </Typography>
              <Typography sx={{ color: "#708198", fontSize: "9px" }}>
                سيظهر الاختبار للفصول المحددة وفق تاريخ البداية والنهاية.
              </Typography>
            </Box>
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} gap={0.7}>
            <Button
              type="button"
              onClick={() => navigate("/teacher/exams")}
              variant="text"
              sx={{ color: "#708198", fontSize: "10px", fontWeight: 800 }}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={
                  saving ||
                  loadingOptions ||
                  loadingExam ||
                  (isEdit && loadedExamId !== id) ||
                  (!isMakeupEdit && (criteriaLoading ||
                    !offerings.length ||
                    (!ministry && criteriaChecked && !hasGradesCriteria)))
                }
              variant="contained"
              startIcon={
                saving ? <CircularProgress size={15} color="inherit" /> : <SaveRounded />
              }
              sx={{
                minHeight: 42,
                px: 2.3,
                color: "#122F4D",
                backgroundColor: "#F2D792",
                borderRadius: "11px",
                boxShadow: "none",
                fontSize: "10px",
                fontWeight: 900,
                textTransform: "none",
                "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
                "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
              }}
            >
              {saving
                ? "جارٍ الحفظ"
                : isEdit
                ? "حفظ التعديلات"
                : "إنشاء الاختبار"}
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
};

export default TeacherExamAdd;
