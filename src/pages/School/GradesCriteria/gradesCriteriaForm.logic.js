export const LIST_KEYS = [
  "items",
  "results",
  "docs",
  "rows",
  "records",
  "list",
  "data",
  "subjectOfferings",
  "offerings",
  "subjects",
  "gradeLevels",
  "terms",
  "academicYears",
  "years",
];

export const GRADE_FIELDS = [
  "final",
  "activities",
  "projects",
  "assignments",
  "quizzes",
];

export const PAYLOAD_FIELDS = [
  "subjectOfferingId",
  ...GRADE_FIELDS,
  "projectsCount",
  "assignmentsCount",
  "quizzesCount",
  "passingGrade",
];

export const CREATE_DEFAULT_VALUES = {
  passingGrade: 50,
  final: 100,
  activities: 0,
  projects: 0,
  projectsCount: 0,
  assignments: 0,
  assignmentsCount: 0,
  quizzes: 0,
  quizzesCount: 0,
};

export const FORM_CARD_SX = {
  p: { xs: 1.35, md: 1.8 },
  mt: 1.15,
  border: "1px solid rgba(36,74,112,0.075)",
  borderRadius: "20px",
  background:
    "linear-gradient(180deg, rgba(255,252,247,0.98), rgba(255,255,255,0.96))",
  boxShadow: "0 12px 30px rgba(18,47,77,0.055)",
  "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
    minHeight: 54,
    backgroundColor: "#fff",
    borderRadius: "14px",
    fontSize: "13px",
  },
};

export const idOf = (value) =>
  String(value?._id || value?.id || value || "").trim();

export const unwrap = (value) => {
  let current = value;
  for (let i = 0; i < 6; i += 1) {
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
  return current;
};

export const extractList = (value) => {
  const root = unwrap(value);
  if (Array.isArray(root)) return root;
  if (!root || typeof root !== "object") return [];
  for (const key of LIST_KEYS) {
    if (Array.isArray(root?.[key])) return root[key];
  }
  return [];
};

export const mapById = (items = []) =>
  new Map(items.map((item) => [idOf(item), item]).filter(([id]) => id));

export const labelOfSubject = (item) => {
  const name = item?.subjectName || item?.name || item?.title || "مادة";
  const code = item?.subjectCode || item?.code || "";
  return code ? `${name} - ${code}` : name;
};

export const labelOfGrade = (item) =>
  item?.name || item?.gradeName || item?.title || "صف";

export const labelOfTerm = (item) =>
  item?.name || item?.termName || item?.title || `الترم ${item?.order || ""}`.trim();

export const labelOfYear = (item) =>
  item?.name || item?.title || item?.label || "";

export const getCriteriaOfferingId = (criteria) =>
  idOf(criteria?.subjectOfferingId || criteria?.subjectOffering);

export const getResponseId = (response) => {
  const data = unwrap(response);
  return idOf(data?.gradesCriteria || data);
};

export const getErrorMessage = (response, fallback) =>
  response?.message ||
  response?.data?.message ||
  (typeof response === "string" ? response : fallback);

export const numberOrZero = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;

export const totalOf = (values) =>
  GRADE_FIELDS.reduce((sum, key) => sum + Number(values?.[key] || 0), 0);

export const toForm = (criteria = {}) => ({
  subjectOfferingId: getCriteriaOfferingId(criteria),
  final: numberOrZero(criteria?.final),
  activities: numberOrZero(criteria?.activities),
  projects: numberOrZero(criteria?.projects),
  projectsCount: numberOrZero(criteria?.projectsCount),
  assignments: numberOrZero(criteria?.assignments),
  assignmentsCount: numberOrZero(criteria?.assignmentsCount),
  quizzes: numberOrZero(criteria?.quizzes),
  quizzesCount: numberOrZero(criteria?.quizzesCount),
  passingGrade:
    criteria?.passingGrade === undefined || criteria?.passingGrade === null
      ? 50
      : numberOrZero(criteria?.passingGrade),
});

export const buildWeightsPayload = (values = {}) => ({
  final: numberOrZero(values.final),
  assignments: numberOrZero(values.assignments),
  assignmentsCount: numberOrZero(values.assignmentsCount),
  activities: numberOrZero(values.activities),
  projects: numberOrZero(values.projects),
  projectsCount: numberOrZero(values.projectsCount),
  quizzes: numberOrZero(values.quizzes),
  quizzesCount: numberOrZero(values.quizzesCount),
  passingGrade: numberOrZero(values.passingGrade),
});

export const normalizePayload = (values = {}) => ({
  subjectOfferingId: idOf(values.subjectOfferingId),
  ...buildWeightsPayload(values),
});

export const samePayload = (a, b) =>
  PAYLOAD_FIELDS.every((key) => String(a?.[key] ?? "") === String(b?.[key] ?? ""));

export const isDuplicateCriteriaMessage = (message) =>
  /duplicate|already exists|موجود بالفعل|مكرر/i.test(String(message));

export const buildOfferingCatalogEntries = ({
  rawOfferings = [],
  subjects = [],
  grades = [],
  terms = [],
  years = [],
  sort = false,
}) => {
  const subjectMap = mapById(subjects);
  const gradeMap = mapById(grades);
  const termMap = mapById(terms);
  const yearMap = mapById(years);

  const seen = new Set();
  const deduped = rawOfferings.filter((offering) => {
    const offeringId = idOf(offering);
    if (!offeringId || seen.has(offeringId)) return false;
    seen.add(offeringId);
    return true;
  });

  const entries = deduped
    .map((offering) => {
      const id = idOf(offering);
      const subjectValue = offering?.subjectId || offering?.subject;
      const gradeValue = offering?.gradeLevelId || offering?.gradeLevel;
      const termValue =
        offering?.termId || offering?.term || offering?.__termId;

      const subject =
        (subjectValue && typeof subjectValue === "object"
          ? subjectValue
          : null) || subjectMap.get(idOf(subjectValue));

      const grade =
        (gradeValue && typeof gradeValue === "object" ? gradeValue : null) ||
        gradeMap.get(idOf(gradeValue));

      const term =
        (termValue && typeof termValue === "object" ? termValue : null) ||
        termMap.get(idOf(termValue));

      const yearValue =
        term?.academicYearId ||
        term?.__academicYearId ||
        offering?.academicYearId;

      const year =
        (yearValue && typeof yearValue === "object" ? yearValue : null) ||
        yearMap.get(idOf(yearValue));

      const parts = [
        labelOfSubject(subject || {}),
        labelOfGrade(grade || {}),
        labelOfTerm(term || {}),
        labelOfYear(year || {}),
      ].filter(Boolean);

      return {
        id,
        label: parts.join(" • "),
        gradeLabel: labelOfGrade(grade || {}),
        gradeOrder: Number(grade?.order ?? 999),
        raw: offering,
      };
    })
    .filter((item) => item.id);

  if (sort) {
    entries.sort(
      (a, b) =>
        a.gradeOrder - b.gradeOrder || a.label.localeCompare(b.label, "ar")
    );
  }

  return entries;
};

export const ensureCurrentOfferingInCatalog = (loaded, gradesCriteria) => {
  const currentId = getCriteriaOfferingId(gradesCriteria);
  if (!currentId || loaded.some((item) => item.id === currentId)) {
    return loaded;
  }

  const offering =
    gradesCriteria?.subjectOffering ||
    (gradesCriteria?.subjectOfferingId &&
    typeof gradesCriteria.subjectOfferingId === "object"
      ? gradesCriteria.subjectOfferingId
      : null);

  return [
    {
      id: currentId,
      label: offering
        ? `${labelOfSubject(offering?.subjectId || {})} • ${labelOfGrade(
            offering?.gradeLevelId || {}
          )} • ${labelOfTerm(offering?.termId || {})}`
        : `عرض المادة ${currentId.slice(-6)}`,
    },
    ...loaded,
  ];
};

export const computeMissingGradesSummary = (missing = []) => {
  const counts = new Map();
  missing.forEach((item) =>
    counts.set(item.gradeLabel, (counts.get(item.gradeLabel) || 0) + 1)
  );
  return Array.from(counts.entries());
};
