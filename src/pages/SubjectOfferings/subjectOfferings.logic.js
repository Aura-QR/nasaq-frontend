import {
  normalizePreference,
  planRowChanged,
} from "../../shared/timetable/slotPreference.js";
import { colorTokens } from "../../utils/theme/colorTokens.js";

export const ASSESSMENT_LABELS = {
  continuous: "تقويم مستمر",
  final_exam: "تقويم ختامي",
};

export const COLORS = {
  navy: colorTokens.navyDeep,
  navy2: colorTokens.navy,
  gold: colorTokens.goldDark,
  goldSoft: colorTokens.goldSoft,
  page: colorTokens.white,
  border: colorTokens.border,
  muted: colorTokens.muted,
  green: colorTokens.assignmentGreen,
  red: colorTokens.teacherRed,
  amber: colorTokens.amber,
};

export const idOf = (value) =>
  String(value?._id || value?.id || value || "").trim();

export const unwrap = (value) => {
  let current = value;

  for (let index = 0; index < 5; index += 1) {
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

export const LIST_KEYS = [
  "items",
  "results",
  "docs",
  "rows",
  "records",
  "academicYears",
  "years",
  "terms",
  "subjects",
  "gradeLevels",
  "grades",
  "offerings",
  "subjectOfferings",
  "classes",
];

export const extractList = (value) => {
  const root = unwrap(value);

  if (Array.isArray(root)) return root;

  if (!root || typeof root !== "object") return [];

  for (const key of LIST_KEYS) {
    if (Array.isArray(root?.[key])) return root[key];
  }

  return [];
};

export const extractEntity = (value) => {
  const root = unwrap(value);

  if (!root || Array.isArray(root) || typeof root !== "object") {
    return null;
  }

  const candidates = [
    root.academicYear,
    root.year,
    root.term,
    root.subject,
    root.gradeLevel,
    root,
  ];

  return (
    candidates.find(
      (item) => item && typeof item === "object" && idOf(item)
    ) || null
  );
};

export const stageIdOfGrade = (grade) =>
  idOf(
    grade?.stageId && typeof grade.stageId === "object"
      ? grade.stageId
      : grade?.stage && typeof grade.stage === "object"
        ? grade.stage
        : grade?.stageId || grade?.stage
  );

export const schoolSettingsOf = (value) => {
  const root = unwrap(value);
  return root?.settings || root || {};
};

export const calculateWeeklyCapacityForStage = ({ stage, schoolSettings }) => {
  const schoolBase = Number(schoolSettings?.periodsPerDay);
  const validSchoolBase =
    Number.isFinite(schoolBase) && schoolBase > 0 ? schoolBase : null;

  const rawStagePeriods = Number(stage?.periodsPerDay);
  const stagePeriods =
    stage?.periodsPerDay !== null &&
    stage?.periodsPerDay !== undefined &&
    Number.isFinite(rawStagePeriods) &&
    rawStagePeriods > 0
      ? rawStagePeriods
      : null;

  const workSchedule = Array.isArray(schoolSettings?.workSchedule)
    ? schoolSettings.workSchedule
    : [];

  if (!workSchedule.length) return null;

  const total = workSchedule.reduce((sum, day) => {
    if (day?.isWorkingDay === false) return sum;

    const rawSchoolDay = Number(day?.periodsPerDay);
    const schoolDay =
      Number.isFinite(rawSchoolDay) && rawSchoolDay > 0
        ? rawSchoolDay
        : validSchoolBase;

    if (!schoolDay) return sum;

    // لو المرحلة لا تحمل عدد حصص خاصًا بها فهي تتبع المدرسة كما هي.
    if (!stagePeriods) return sum + schoolDay;

    // اليوم الكامل يأخذ عدد حصص المرحلة، واليوم المختصر يُقاس بنفس النسبة.
    if (!validSchoolBase || schoolDay === validSchoolBase) {
      return sum + stagePeriods;
    }

    const scaled = Math.floor((stagePeriods * schoolDay) / validSchoolBase);
    return sum + Math.max(1, Math.min(stagePeriods, scaled));
  }, 0);

  return total > 0 ? total : null;
};

export const getMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

export const labelOfSubject = (subject) => {
  const name =
    subject?.subjectName ||
    subject?.name ||
    subject?.title ||
    "مادة غير معروفة";
  const code = subject?.subjectCode || subject?.code || "";

  return code ? `${name} - ${code}` : name;
};

export const labelOfGrade = (grade) =>
  grade?.name || grade?.gradeName || grade?.title || "صف غير معروف";

export const labelOfTerm = (term) =>
  term?.name || term?.termName || term?.title || "ترم غير معروف";

export const normalizeCollection = (items, labelGetter) =>
  items
    .map((item) => ({
      ...item,
      _id: idOf(item),
      label: labelGetter(item),
    }))
    .filter((item) => item._id);

export const buildDraftMapsFromOfferings = (loadedOfferings = []) => {
  const planDraft = Object.fromEntries(
    loadedOfferings
      .map((item) => {
        const offeringId = idOf(item);
        const rawValue = Number(item?.periodsPerWeek ?? 0);
        const periodsPerWeek = Number.isFinite(rawValue) ? rawValue : 0;

        return offeringId ? [offeringId, periodsPerWeek] : null;
      })
      .filter(Boolean)
  );

  const preferenceDraft = Object.fromEntries(
    loadedOfferings
      .map((item) => {
        const offeringId = idOf(item);
        return offeringId
          ? [offeringId, normalizePreference(item?.slotPreference)]
          : null;
      })
      .filter(Boolean)
  );

  const assessmentDraft = Object.fromEntries(
    loadedOfferings
      .map((item) => {
        const offeringId = idOf(item);
        return offeringId ? [offeringId, item?.assessmentType || ""] : null;
      })
      .filter(Boolean)
  );

  return { planDraft, preferenceDraft, assessmentDraft };
};

export const normalizeOfferings = (
  offerings = [],
  { subjectMap = new Map(), gradeMap = new Map(), termMap = new Map() } = {}
) =>
  offerings
    .map((item) => {
      const subjectValue = item?.subjectId || item?.subject;
      const gradeValue = item?.gradeLevelId || item?.gradeLevel;
      const termValue = item?.termId || item?.term;

      const subjectId = idOf(subjectValue);
      const gradeLevelId = idOf(gradeValue);
      const termId = idOf(termValue);

      const subject =
        (subjectValue && typeof subjectValue === "object"
          ? subjectValue
          : null) || subjectMap.get(subjectId);
      const grade =
        (gradeValue && typeof gradeValue === "object" ? gradeValue : null) ||
        gradeMap.get(gradeLevelId);
      const term =
        (termValue && typeof termValue === "object" ? termValue : null) ||
        termMap.get(termId);

      return {
        raw: item,
        id: idOf(item),
        subjectId,
        gradeLevelId,
        termId,
        subjectLabel: labelOfSubject(subject || {}),
        subjectCode:
          subject?.subjectCode || subject?.code || item?.subjectCode || "",
        gradeLabel: labelOfGrade(grade || {}),
        termLabel: labelOfTerm(term || {}),
        periodsPerWeek: Number.isFinite(Number(item?.periodsPerWeek))
          ? Number(item?.periodsPerWeek)
          : 0,
        slotPreference: normalizePreference(item?.slotPreference),
        assessmentType: item?.assessmentType || "",
        subjectAssessmentType: subject?.assessmentType || "",
        isActivity: Boolean(subject?.isActivity),
      };
    })
    .filter((item) => item.id);

export const filterVisibleOfferings = (
  normalizedOfferings = [],
  { selectedGradeId = "", search = "" } = {}
) => {
  const normalizedSearch = search.trim().toLowerCase();

  return normalizedOfferings.filter((item) => {
    if (
      selectedGradeId &&
      item.gradeLevelId &&
      item.gradeLevelId !== selectedGradeId
    ) {
      return false;
    }

    if (!normalizedSearch) return true;

    return [
      item.subjectLabel,
      item.subjectCode,
      item.gradeLabel,
      item.termLabel,
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  });
};

export const isAssessmentChanged = (item, assessmentDraft = {}) =>
  assessmentDraft[item.id] !== undefined &&
  (assessmentDraft[item.id] || "") !== (item.assessmentType || "");

export const computeChangedPlanEntries = (
  normalizedOfferings = [],
  { planDraft = {}, preferenceDraft = {}, assessmentDraft = {} } = {}
) =>
  normalizedOfferings
    .filter((item) => {
      const draftValue = planDraft[item.id];

      if (draftValue === "" || draftValue === undefined) {
        return false;
      }

      return (
        planRowChanged(item, draftValue, preferenceDraft[item.id]) ||
        isAssessmentChanged(item, assessmentDraft)
      );
    })
    .map((item) => ({
      subjectOfferingId: item.id,
      periodsPerWeek: Number(planDraft[item.id]),
      slotPreference: normalizePreference(preferenceDraft[item.id]),
      // يُرسل فقط إذا تغيّر: الخادم ينسخه إلى بقية ترمات السنة، فإرساله
      // مع كل تعديل لعدد الحصص قد يعيد ضبط ترم آخر دون قصد.
      ...(isAssessmentChanged(item, assessmentDraft)
        ? { assessmentType: assessmentDraft[item.id] || null }
        : {}),
    }));

export const hasInvalidPlanValues = (
  normalizedOfferings = [],
  planDraft = {}
) =>
  normalizedOfferings.some((item) => {
    const value = planDraft[item.id];

    if (value === "" || value === undefined) return true;

    const numericValue = Number(value);

    return (
      !Number.isFinite(numericValue) || numericValue < 0 || numericValue > 20
    );
  });

export const computeGradePlanTotals = (
  normalizedOfferings = [],
  planDraft = {}
) => {
  const totals = new Map();

  normalizedOfferings.forEach((item) => {
    if (!item.gradeLevelId) return;

    const value = Number(
      planDraft[item.id] === "" || planDraft[item.id] === undefined
        ? 0
        : planDraft[item.id]
    );

    const current = totals.get(item.gradeLevelId) || {
      gradeLevelId: item.gradeLevelId,
      gradeLabel: item.gradeLabel,
      total: 0,
    };

    current.total += Number.isFinite(value) ? value : 0;
    totals.set(item.gradeLevelId, current);
  });

  return Array.from(totals.values());
};

export const computeGradeCapacityStatus = (
  grade,
  { capacityByGrade = {}, selectedGradeId = "", slotsPerWeek = null } = {}
) => {
  const gradeCapacity = Number(capacityByGrade[grade.gradeLevelId]);
  const effectiveCapacity =
    Number.isFinite(gradeCapacity) && gradeCapacity > 0
      ? gradeCapacity
      : selectedGradeId && selectedGradeId === grade.gradeLevelId
        ? Number(slotsPerWeek)
        : null;
  const capacityKnown =
    Number.isFinite(effectiveCapacity) && effectiveCapacity > 0;
  const missing = capacityKnown
    ? Math.max(0, effectiveCapacity - grade.total)
    : 0;
  const excess = capacityKnown
    ? Math.max(0, grade.total - effectiveCapacity)
    : 0;
  const complete = capacityKnown && missing === 0 && excess === 0;
  const statusColor = excess
    ? COLORS.red
    : complete
      ? COLORS.green
      : capacityKnown
        ? COLORS.amber
        : COLORS.navy;
  const statusBackground = excess
    ? "#fff0f0"
    : complete
      ? "#edf8f3"
      : capacityKnown
        ? "#fff8e8"
        : "#eef3f7";
  const progressValue = capacityKnown
    ? Math.min(100, Math.max(0, (grade.total / effectiveCapacity) * 100))
    : 0;
  const statusText = !capacityKnown
    ? `${grade.total} حصة أسبوعيًا`
    : excess
      ? `تجاوزت السعة بـ ${excess} حصة`
      : complete
        ? `الخطة مكتملة (${grade.total} / ${effectiveCapacity})`
        : `متبقي توزيع ${missing} حصة (${grade.total} / ${effectiveCapacity})`;

  return {
    effectiveCapacity,
    capacityKnown,
    missing,
    excess,
    complete,
    statusColor,
    statusBackground,
    progressValue,
    statusText,
  };
};

export const computeOfferingStatistics = (normalizedOfferings = []) => ({
  total: normalizedOfferings.length,
  subjects: new Set(
    normalizedOfferings.map((item) => item.subjectId).filter(Boolean)
  ).size,
  grades: new Set(
    normalizedOfferings.map((item) => item.gradeLevelId).filter(Boolean)
  ).size,
});

export const isDuplicateOfferingMessage = (message) =>
  /already exists|duplicate|موجود بالفعل/i.test(String(message));

export const findSourceAcademicYear = (academicYears = [], selectedYearId) => {
  if (!selectedYearId || academicYears.length < 2) return null;

  const currentIndex = academicYears.findIndex(
    (item) => item._id === selectedYearId
  );
  const source =
    academicYears[currentIndex + 1] ||
    academicYears.find((item) => item._id !== selectedYearId);

  if (!source?._id || source._id === selectedYearId) return null;

  return source;
};

export const resolveImportRowStatusMeta = (status) => {
  switch (status) {
    case "created":
      return {
        label: "سيتم إنشاء عرض",
        bgcolor: "rgba(22,134,95,0.10)",
        color: COLORS.green,
      };

    case "updated":
      return {
        label: "سيتم التحديث",
        bgcolor: "rgba(36,74,112,0.09)",
        color: COLORS.navy2,
      };

    case "error":
      return {
        label: "خطأ",
        bgcolor: "rgba(209,67,67,0.10)",
        color: COLORS.red,
      };

    default:
      return {
        label: status || "نتيجة",
        bgcolor: "#f2f4f6",
        color: COLORS.muted,
      };
  }
};
