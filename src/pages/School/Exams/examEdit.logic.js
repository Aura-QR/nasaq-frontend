export const FORM_CARD_SX = {
  p: { xs: 1.5, md: 2 },
  mt: 1.25,
  overflow: "visible",
  border: "1px solid rgba(36,74,112,0.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream)",
  boxShadow: "0 12px 28px rgba(18,47,77,0.06)",

  "& .MuiFormControl-root": {
    width: "100%",
    margin: 0,
  },

  "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
    minHeight: 48,
    backgroundColor: "var(--color-white)",
    borderRadius: "12px",
  },

  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(36,74,112,0.16)",
  },

  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(36,74,112,0.28)",
  },

  "& .MuiOutlinedInput-root.Mui-focused": {
    boxShadow: "0 0 0 3px rgba(211,164,79,0.10)",
  },

  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--color-gold)",
    borderWidth: "1px",
  },

  "& .MuiInputLabel-root": {
    px: 0.65,
    color: "var(--color-muted)",
    backgroundColor: "var(--color-cream)",
    fontSize: "10.5px",
    fontWeight: 700,
  },
};

export const getResponseData = (response) =>
  response?.data?.data || response?.data || response;

export const getResponseId = (response) => {
  const payload = getResponseData(response);

  return (
    payload?._id || payload?.id || payload?.exam?._id || payload?.exam?.id || ""
  );
};

export const normalizeId = (value) => {
  const resolved = value?.target?.value ?? value;

  if (resolved && typeof resolved === "object") {
    return String(resolved?._id || resolved?.id || resolved?.value || "").trim();
  }

  return String(resolved || "").trim();
};

export const getArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null || value === "") {
    return [];
  }

  return [value];
};

export const extractList = (value) => {
  let current = value;

  for (let index = 0; index < 6; index += 1) {
    if (
      !current ||
      Array.isArray(current) ||
      typeof current !== "object" ||
      !("data" in current)
    ) {
      break;
    }

    current = current.data;
  }

  if (Array.isArray(current)) {
    return current;
  }

  if (!current || typeof current !== "object") {
    return [];
  }

  for (const key of [
    "docs",
    "items",
    "results",
    "rows",
    "records",
    "academicYears",
    "years",
    "terms",
    "gradeLevels",
    "grades",
    "classes",
    "subjects",
    "offerings",
    "subjectOfferings",
  ]) {
    if (Array.isArray(current?.[key])) {
      return current[key];
    }
  }

  return [];
};

export const mapAcademicYear = (item) => ({
  id: normalizeId(item),
  name: item?.name || item?.label || item?.title || "سنة دراسية",
});

export const mapTerm = (item) => ({
  id: normalizeId(item),
  name:
    item?.name ||
    item?.label ||
    item?.title ||
    `الترم ${item?.order || ""}`.trim(),
  order: Number(item?.order || 0),
});

export const getOfferingSubject = (offering) =>
  offering?.subjectId || offering?.subject || null;

export const getOfferingGradeLevelId = (offering) =>
  normalizeId(offering?.gradeLevelId || offering?.gradeLevel);

export const mapSubjectFromOffering = (offering) => {
  const subject = getOfferingSubject(offering);
  const id = normalizeId(subject);
  const name =
    subject?.subjectName || subject?.name || offering?.subjectName || "مادة";
  const code =
    subject?.subjectCode || subject?.code || offering?.subjectCode || "";

  return {
    id,
    name: code ? `${name} - ${code}` : name,
  };
};

export const mapGradeLevel = (item) => ({
  id: normalizeId(item),
  name:
    item?.name || item?.label || item?.title || item?.gradeName || "صف دراسي",
  order: Number(item?.order || 0),
});

export const localizeFieldError = (message) => {
  if (!message) {
    return "";
  }

  const normalized = String(message).trim();

  if (
    normalized === "This Field Is Required" ||
    normalized.toLowerCase() === "this field is required"
  ) {
    return "هذا الحقل مطلوب";
  }

  return normalized;
};

export const mapClass = (item) => {
  const id = normalizeId(item);
  const grade = item?.gradeLevelId || item?.gradeLevel || null;
  const gradeName = grade?.name || item?.gradeLevelName || "";
  const room = item?.roomNumber || item?.name || "";
  const label = [gradeName, room].filter(Boolean).join(" - ");

  return {
    id,
    name: label || `فصل ${id.slice(-4)}`,
    gradeLevelId: normalizeId(grade),
  };
};

export const criteriaMatchesSelection = (
  criteria,
  { subjectId, academicYearId, termId, gradeLevelId, yearTermIds }
) => {
  const offering =
    criteria?.subjectOffering ||
    (criteria?.subjectOfferingId &&
    typeof criteria.subjectOfferingId === "object"
      ? criteria.subjectOfferingId
      : null);

  const criteriaSubjectId = normalizeId(
    criteria?.subjectId ||
      criteria?.subject ||
      offering?.subjectId ||
      offering?.subject
  );

  if (!criteriaSubjectId || criteriaSubjectId !== subjectId) {
    return false;
  }

  const criteriaYearId = normalizeId(
    criteria?.academicYearId ||
      (criteria?.academicYear && typeof criteria.academicYear === "object"
        ? criteria.academicYear
        : "") ||
      offering?.academicYearId
  );

  const criteriaTermId = normalizeId(
    criteria?.termId || criteria?.term || offering?.termId || offering?.term
  );

  const criteriaGradeLevelId = normalizeId(
    criteria?.gradeLevelId ||
      criteria?.gradeLevel ||
      offering?.gradeLevelId ||
      offering?.gradeLevel
  );

  /*
   * الشكل الجديد:
   * Grades Criteria محفوظ بـ subjectId + academicYearId.
   * هنا لا نشترط Subject Offering أو termId.
   */
  if (criteriaYearId && academicYearId) {
    return criteriaYearId === academicYearId;
  }

  /*
   * الشكل القديم:
   * Grades Criteria محفوظ بـ subjectOfferingId فقط.
   * الـSubject Offering يحمل الصف والترم، فنطابقهم مع
   * اختيارات صفحة الاختبار.
   */
  if (offering) {
    if (
      gradeLevelId &&
      criteriaGradeLevelId &&
      criteriaGradeLevelId !== gradeLevelId
    ) {
      return false;
    }

    if (termId && criteriaTermId && criteriaTermId !== termId) {
      return false;
    }

    if (termId && criteriaTermId === termId) {
      return true;
    }

    if (criteriaTermId && yearTermIds.has(criteriaTermId)) {
      return true;
    }

    /*
     * بعض الـresponses القديمة لا تعمل populate للترم
     * ولكن تعمل populate للصف والمادة فقط.
     */
    if (gradeLevelId && criteriaGradeLevelId === gradeLevelId) {
      return true;
    }
  }

  return false;
};

export const getErrorMessage = (response, fallback) =>
  response?.message ||
  response?.data?.message ||
  (typeof response === "string" ? response : fallback);

export const createQuestion = () => ({
  question: "",
  type: "mcq",
  marks: "",
  modelAnswer: "",
  options: ["", "", "", ""],
  correctAnswer: "",
});

export const normalizeQuestion = (question = {}) => ({
  question: question?.question || "",
  type: question?.type || "mcq",
  marks: question?.marks ?? "",
  modelAnswer: question?.modelAnswer || "",
  options:
    question?.type === "true_false"
      ? ["صح", "خطأ"]
      : question?.type === "essay"
        ? []
        : [
            ...(Array.isArray(question?.options) ? question.options : []),
            "",
            "",
            "",
            "",
          ].slice(0, 4),
  correctAnswer: question?.correctAnswer || "",
});

export const validateExamDates = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return true;
  }

  return new Date(endDate) >= new Date(startDate);
};

export const getExamOffering = (exam) => {
  const candidates = [
    exam?.subjectOffering,
    exam?.gradesCriteria?.subjectOfferingId,
    exam?.gradesCriteria?.subjectOffering,
  ];

  return (
    candidates.find((item) => item && typeof item === "object") || null
  );
};

export const findDirectAcademicYearId = (exam) => {
  const directCandidates = [
    exam?.academicYearId,
    exam?.academicYear,
    exam?.gradesCriteria?.academicYearId,
    exam?.gradesCriteria?.academicYear,
    getExamOffering(exam)?.academicYearId,
  ];

  for (const candidate of directCandidates) {
    const id = normalizeId(candidate);
    const canUseDirectly =
      candidate && typeof candidate === "object"
        ? Boolean(id)
        : /^[a-f\d]{24}$/i.test(id);

    if (canUseDirectly) {
      return id;
    }
  }

  return "";
};

export const buildExamInitialFormValues = (exam, resolvedYearId) => {
  const offering = getExamOffering(exam);

  const resolvedTermId = normalizeId(
    offering?.termId || offering?.term || exam?.termId || exam?.term
  );

  const resolvedSubjectId = normalizeId(
    offering?.subjectId ||
      offering?.subject ||
      exam?.gradesCriteria?.subjectId ||
      exam?.subjectId ||
      exam?.subject
  );

  const resolvedGradeLevelId = normalizeId(
    offering?.gradeLevelId ||
      offering?.gradeLevel ||
      exam?.gradeLevelId ||
      exam?.gradeLevel
  );

  const resolvedOfferingId = normalizeId(exam?.subjectOfferingId || offering);

  const normalizedClasses = getArray(
    exam?.classIds?.length ? exam.classIds : exam?.classes
  )
    .map(normalizeId)
    .filter(Boolean);

  const normalizedQuestions = getArray(exam?.questions).map(normalizeQuestion);

  return {
    grade: exam?.grade,
    academicYearId: resolvedYearId,
    termId: resolvedTermId,
    gradeLevelId: resolvedGradeLevelId,
    subjectId: resolvedSubjectId,
    subjectOfferingId: resolvedOfferingId,
    examType: exam?.examType || "",
    startDate: exam?.startDate ? String(exam.startDate).slice(0, 10) : "",
    endDate: exam?.endDate ? String(exam.endDate).slice(0, 10) : "",
    duration: exam?.duration ?? "",
    questions:
      normalizedQuestions.length > 0 ? normalizedQuestions : [createQuestion()],
    classIds: normalizedClasses,
  };
};

export const buildSubjectOptionsFromOfferings = (offerings = []) => {
  const map = new Map();

  offerings.forEach((offering) => {
    const subject = mapSubjectFromOffering(offering);
    if (subject.id && !map.has(subject.id)) {
      map.set(subject.id, subject);
    }
  });

  return Array.from(map.values());
};

export const findMatchingOffering = (
  offerings = [],
  { subjectId, gradeLevelId, termId }
) =>
  offerings.find((offering) => {
    const offeringSubjectId = mapSubjectFromOffering(offering).id;
    const offeringGradeLevelId = getOfferingGradeLevelId(offering);
    const offeringTermId = normalizeId(offering?.termId || offering?.term);

    return (
      offeringSubjectId === subjectId &&
      (!offeringGradeLevelId || offeringGradeLevelId === gradeLevelId) &&
      (!offeringTermId || offeringTermId === termId)
    );
  });

export const filterClassOptionsForGrade = (schoolClasses = [], gradeLevelId = "") =>
  schoolClasses
    .map(mapClass)
    .filter(
      (item) =>
        item.id &&
        (!gradeLevelId ||
          !item.gradeLevelId ||
          item.gradeLevelId === gradeLevelId)
    );

export const hasInvalidExamQuestions = (questions = []) =>
  (questions || []).some(
    (q) =>
      !q.question?.trim() ||
      (q.type !== "essay" &&
        (!q.correctAnswer?.trim() || !q.options.includes(q.correctAnswer)))
  );
