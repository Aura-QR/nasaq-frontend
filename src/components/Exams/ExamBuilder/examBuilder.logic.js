export const EXAM_TYPES = [
  { value: "quiz", label: "اختبار قصير" },
  { value: "assignment", label: "واجب" },
  { value: "activity", label: "نشاط" },
  { value: "final", label: "اختبار نهائي" },
];

export const FIELD_SX = {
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

export const createQuestion = (source = {}) => ({
  localId:
    globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  question: source.question || "",
  type: source.type || "mcq",
  marks: source.marks ?? "",
  modelAnswer: source.modelAnswer || "",
  options:
    source.type === "true_false"
      ? ["صح", "خطأ"]
      : source.type === "essay"
        ? []
        : Array.isArray(source.options)
          ? [...source.options.slice(0, 4), "", "", "", ""].slice(0, 4)
          : ["", "", "", ""],
  correctAnswer: source.correctAnswer || "",
});

export const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }

  return String(value || "").trim();
};

export const unwrapResponse = (response) => {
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

export const extractCollection = (response, keys = []) => {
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
export const getEnrollmentCount = (response) => {
  const raw = response?.data ?? response;
  const payload = unwrapResponse(response);
  const sources = [raw, raw?.data, payload];
  for (const source of sources) {
    for (const value of [
      source?.pagination?.total,
      source?.pagination?.totalDocs,
      source?.pagination?.totalItems,
      source?.meta?.total,
      source?.meta?.totalDocs,
      source?.total,
      source?.totalDocs,
      source?.totalItems,
    ]) {
      if (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        Number.isFinite(Number(value))
      ) {
        return Number(value);
      }
    }
  }
  return extractCollection(response, ["enrollments", "students"]).length;
};

export const extractEntity = (response) => {
  const payload = unwrapResponse(response);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return payload.teacher || payload.profile || payload;
};

export const extractExamEntity = (response) => {
  const payload = unwrapResponse(response);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return payload.exam || payload;
};

export const getExamOffering = (exam) => {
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

  return candidates.find((value) => value && typeof value === "object") || null;
};

export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const isFailedResponse = (response) =>
  typeof response === "string" ||
  response?.status === false ||
  Number(response?.statusCode) >= 400;

export const getCriteriaWeightForType = (criteria, type) => {
  if (!criteria) return 0;

  const fieldMap = {
    final: "final",
    assignment: "assignments",
    activity: "activities",
    quiz: "quizzes",
  };

  const field = fieldMap[type];

  return Number(field ? criteria?.[field] : 0) || 0;
};

export const getSubjectEntity = (offering) =>
  offering?.subjectId || offering?.subject || offering?.subjectEntity || {};

export const getOfferingLabel = (offering, index) => {
  const subject = getSubjectEntity(offering);
  const subjectName =
    subject?.subjectName ||
    subject?.name ||
    offering?.subjectName ||
    `مادة ${index + 1}`;
  const subjectCode =
    subject?.subjectCode || subject?.code || offering?.subjectCode || "";
  const grade =
    offering?.gradeLevelId?.name ||
    offering?.gradeLevel?.name ||
    offering?.gradeName ||
    "";
  const term = offering?.termId?.name || offering?.term?.name || "";

  return [
    [subjectName, subjectCode].filter(Boolean).join(" - "),
    grade,
    term,
  ]
    .filter(Boolean)
    .join(" • ");
};

export const getClassLabel = (classEntity, index) => {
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

export const getClassOfferingIds = (classEntity) => {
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

export const getOfferingGradeId = (offering) =>
  normalizeId(
    offering?.gradeLevelId || offering?.gradeLevel || offering?.classLevelId
  );

export const getClassGradeId = (classEntity) =>
  normalizeId(
    classEntity?.gradeLevelId ||
      classEntity?.gradeLevel ||
      classEntity?.classLevelId
  );

export const collectOfferingCandidates = (items) => {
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

export const buildLectureClassesMap = (lectures = []) => {
  const map = new Map();
  lectures.forEach((lecture) => {
    const offeringId = normalizeId(lecture?.subjectOfferingId);
    const classId = normalizeId(lecture?.classId);
    if (!offeringId || !classId) return;
    if (!map.has(offeringId)) map.set(offeringId, new Set());
    map.get(offeringId).add(classId);
  });
  return map.size ? map : null;
};

export const mergeEligibleTeacherClasses = ({
  myClasses = [],
  schoolClasses = [],
  assignments = [],
}) => {
  const allowedClassIds = new Set();
  const allGrades = new Set();
  assignments.forEach((assignment) => {
    const offering =
      assignment?.subjectOfferingId || assignment?.subjectOffering;
    const gradeId = getOfferingGradeId(offering);
    const assignedClassId = normalizeId(assignment?.classId);
    if (assignedClassId) allowedClassIds.add(assignedClassId);
    else if (gradeId) allGrades.add(gradeId);
  });
  const eligibleSchoolClasses = schoolClasses.filter(
    (item) =>
      allowedClassIds.has(normalizeId(item)) ||
      allGrades.has(getClassGradeId(item))
  );
  const classMap = new Map();
  [...myClasses, ...eligibleSchoolClasses].forEach((item) => {
    const classId = normalizeId(item);
    if (classId) {
      classMap.set(classId, { ...(classMap.get(classId) || {}), ...item });
    }
  });
  return [...classMap.values()];
};

export const computeEnabledExamTypes = ({
  ministry = false,
  selectedOffering = null,
  selectedCriteria = null,
}) => {
  if (ministry) {
    const assessmentType =
      selectedOffering?.assessmentType ??
      selectedOffering?.subjectId?.assessmentType ??
      selectedOffering?.subject?.assessmentType;

    return new Set(
      EXAM_TYPES.filter(
        (type) =>
          type.value !== "final" || ["final_exam"].includes(assessmentType)
      ).map((type) => type.value)
    );
  }

  return new Set(
    EXAM_TYPES.filter(
      (type) => getCriteriaWeightForType(selectedCriteria, type.value) > 0
    ).map((type) => type.value)
  );
};

export const filterAvailableClasses = ({
  classes = [],
  selectedOffering = null,
  subjectOfferingId = "",
  lectureClasses = null,
  fallbackToAllClasses = false,
}) => {
  if (!subjectOfferingId) return classes;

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

  return fallbackToAllClasses ? (matched.length ? matched : classes) : matched;
};

export const validateExamBuilderForm = ({
  isTeacherVariant = false,
  isMakeupEdit = false,
  ministry = false,
  subjectOfferingId = "",
  criteriaChecked = false,
  hasGradesCriteria = false,
  examType = "",
  enabledExamTypes = new Set(),
  classIds = [],
  availableClasses = [],
  startDate = "",
  endDate = "",
  duration = 0,
  questions = [],
}) => {
  const errors = {};

  if (!isMakeupEdit) {
    if (!subjectOfferingId) {
      errors.subjectOfferingId = "اختر المادة الدراسية";
    } else if (!ministry && criteriaChecked && !hasGradesCriteria) {
      errors.subjectOfferingId = "لا يوجد توزيع درجات لهذه المادة";
    }

    if (
      !ministry &&
      criteriaChecked &&
      hasGradesCriteria &&
      examType &&
      !enabledExamTypes.has(examType)
    ) {
      errors.examType = "نوع الاختبار غير مفعّل في توزيع درجات المادة";
    }

    if (isTeacherVariant) {
      if (examType === "final" ? !availableClasses.length : !classIds.length) {
        errors.classIds = "لا توجد فصول متاحة لهذه المادة";
      }
    } else if (!classIds.length) {
      errors.classIds = "اختر فصلًا واحدًا على الأقل";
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

  return errors;
};

export const countCompletedQuestions = (questions = []) =>
  questions.filter(
    (question) =>
      question.question.trim() &&
      (question.type === "essay" ||
        (question.options.every((option) => option.trim()) &&
          question.correctAnswer.trim()))
  ).length;
