import { colorTokens } from "../../../utils/theme/colorTokens.js";

export const COLORS = {
  navy: colorTokens.navyDeep,
  navy2: colorTokens.navy,
  gold: colorTokens.goldDark,
  goldSoft: colorTokens.goldSoft,
  page: colorTokens.white,
  border: colorTokens.assignmentBorder,
  muted: colorTokens.assignmentMuted,
  green: colorTokens.assignmentGreen,
  red: colorTokens.teacherRed,
};

export const idOf = (value) =>
  String(value?._id || value?.id || value || "").trim();

export const unwrap = (value) => {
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

  return current;
};

export const LIST_KEYS = [
  "items",
  "results",
  "docs",
  "rows",
  "records",
  "teachers",
  "classes",
  "offerings",
  "subjectOfferings",
  "assignments",
];

export const extractList = (value) => {
  const root = unwrap(value);

  if (Array.isArray(root)) {
    return root;
  }

  if (!root || typeof root !== "object") {
    return [];
  }

  for (const key of LIST_KEYS) {
    if (Array.isArray(root?.[key])) {
      return root[key];
    }
  }

  return [];
};

export const extractEntity = (value) => {
  const root = unwrap(value);

  if (!root || Array.isArray(root) || typeof root !== "object") {
    return null;
  }

  return root?.academicYear || root?.year || root?.term || root;
};

export const isFailed = (value) => value?.status === false;

export const messageOf = (value, fallback = "حدث خطأ ما") =>
  value?.message || value?.data?.message || value?.error?.message || fallback;

export const getTeacherValue = (assignment) =>
  assignment?.teacherId || assignment?.teacher || null;

export const teacherNameOf = (value) => {
  const directName =
    value?.name ||
    value?.teacherName ||
    value?.fullName ||
    value?.displayName ||
    value?.label ||
    value?.user?.name ||
    value?.userId?.name ||
    value?.profile?.name;

  if (directName && String(directName).trim()) {
    return String(directName).trim();
  }

  const splitName = [value?.firstName, value?.fatherName, value?.familyName]
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join(" ");

  if (splitName) {
    return splitName;
  }

  const nestedSplitName = [
    value?.user?.firstName,
    value?.user?.fatherName,
    value?.user?.familyName,
  ]
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join(" ");

  if (nestedSplitName) {
    return nestedSplitName;
  }

  return (
    value?.username ||
    value?.user?.username ||
    value?.email ||
    value?.user?.email ||
    "معلم"
  );
};

export const getOfferingValue = (assignment) =>
  assignment?.subjectOfferingId || assignment?.subjectOffering || null;

export const getOfferingSubject = (offering) =>
  offering?.subjectId || offering?.subject || offering?.subjectDetails || null;

export const getOfferingGrade = (offering) =>
  offering?.gradeLevelId || offering?.gradeLevel || offering?.grade || null;

export const subjectNameOf = (offering) => {
  const subject = getOfferingSubject(offering);

  return (
    subject?.subjectName ||
    subject?.name ||
    subject?.title ||
    offering?.subjectName ||
    offering?.name ||
    "مادة"
  );
};

export const gradeNameOf = (offering) => {
  const grade = getOfferingGrade(offering);

  return (
    grade?.name ||
    grade?.gradeName ||
    grade?.title ||
    offering?.gradeName ||
    "صف غير معروف"
  );
};

export const offeringLabelOf = (offering) =>
  `${subjectNameOf(offering)} — ${gradeNameOf(offering)}`;

export const termLabelOf = (term) => {
  if (!term || typeof term !== "object") {
    return "";
  }

  return (
    term?.name ||
    term?.title ||
    term?.label ||
    (term?.order ? `الترم ${term.order}` : "")
  );
};

export const classGradeIdOf = (classItem) =>
  idOf(classItem?.gradeLevelId || classItem?.gradeLevel || classItem?.grade);

export const classLabelOf = (classItem) => {
  if (!classItem) {
    return "كل الفصول";
  }

  const name = classItem?.name || classItem?.className || "";
  const room = classItem?.roomNumber || "";

  if (name && room && name !== room) {
    return `${name} — ${room}`;
  }

  return name || room || "فصل";
};

export const assignmentClassValue = (assignment) =>
  assignment?.classId || assignment?.class || null;

export const assignmentClassLabel = (assignment) => {
  const value = assignmentClassValue(assignment);

  if (!value) {
    return "كل الفصول";
  }

  if (typeof value === "object") {
    return classLabelOf(value);
  }

  return "فصل محدد";
};

export const normalizeTeachers = (rows = []) =>
  rows
    .map((item) => ({
      raw: item,
      id: idOf(item),
      name: teacherNameOf(item),
    }))
    .filter((item) => item.id);

export const normalizeOfferings = (rows = []) =>
  rows
    .map((item) => ({
      raw: item,
      id: idOf(item),
      subjectId: idOf(getOfferingSubject(item)),
      gradeLevelId: idOf(getOfferingGrade(item)),
      termId: idOf(item?.termId || item?.term),
      termLabel: termLabelOf(item?.termId || item?.term),
      periodsPerWeek: Number.isFinite(Number(item?.periodsPerWeek))
        ? Number(item?.periodsPerWeek)
        : 0,
      subjectName: subjectNameOf(item),
      gradeName: gradeNameOf(item),
      label: offeringLabelOf(item),
    }))
    .filter((item) => item.id);

export const normalizeTerms = (rows = []) =>
  rows
    .map((item) => ({
      raw: item,
      id: idOf(item),
      label: termLabelOf(item) || "ترم دراسي",
      status: item?.status || "",
      order: Number(item?.order || 0),
    }))
    .filter((item) => item.id)
    .sort((a, b) => a.order - b.order);

export const normalizeClasses = (rows = []) =>
  rows
    .map((item) => ({
      raw: item,
      id: idOf(item),
      gradeLevelId: classGradeIdOf(item),
      academicYearId: idOf(item?.academicYearId || item?.academicYear),
      name: classLabelOf(item),
    }))
    .filter((item) => item.id);

export const deriveFallbackTermsFromOfferings = (normalizedOfferings = []) => {
  const uniqueTerms = new Map();

  normalizedOfferings.forEach((offering) => {
    if (!offering.termId || uniqueTerms.has(offering.termId)) {
      return;
    }

    uniqueTerms.set(offering.termId, {
      id: offering.termId,
      label: offering.termLabel || "ترم دراسي",
      status: "",
      order: 0,
    });
  });

  return Array.from(uniqueTerms.values());
};

export const pickSelectedTermId = (terms = [], preferredTermId = "") => {
  const preferredExists = terms.some((item) => item.id === preferredTermId);
  if (preferredExists) {
    return preferredTermId;
  }

  return (
    terms.find((item) => item?.status === "active")?.id ||
    terms[0]?.id ||
    ""
  );
};

export const normalizeAssignmentRows = (assignments = [], offeringMap = new Map()) =>
  assignments
    .map((assignment) => {
      const teacherValue = getTeacherValue(assignment);
      const offeringValue = getOfferingValue(assignment);
      const offeringId = idOf(offeringValue);
      const mappedOffering = offeringMap.get(offeringId);
      const rawOffering =
        offeringValue && typeof offeringValue === "object"
          ? offeringValue
          : mappedOffering?.raw;
      const classValue = assignmentClassValue(assignment);

      return {
        raw: assignment,
        id: idOf(assignment),
        teacherId: idOf(teacherValue),
        teacherName:
          teacherValue && typeof teacherValue === "object"
            ? teacherNameOf(teacherValue)
            : assignment?.teacherName || "—",
        offeringId,
        termId:
          mappedOffering?.termId ||
          idOf(
            assignment?.termId ||
              assignment?.term ||
              rawOffering?.termId ||
              rawOffering?.term
          ),
        subjectName:
          mappedOffering?.subjectName || subjectNameOf(rawOffering || {}),
        gradeName: mappedOffering?.gradeName || gradeNameOf(rawOffering || {}),
        classId: idOf(classValue),
        className: assignmentClassLabel(assignment),
      };
    })
    .filter((item) => item.id);

export const filterAssignmentsByTerm = (
  normalizedAssignments = [],
  selectedTermId = ""
) =>
  normalizedAssignments.filter(
    (item) =>
      !selectedTermId || !item.termId || item.termId === selectedTermId
  );

export const filterAssignmentsBySearch = (termAssignments = [], search = "") => {
  const query = search.trim().toLowerCase();
  if (!query) {
    return termAssignments;
  }

  return termAssignments.filter((item) =>
    [item.teacherName, item.subjectName, item.gradeName, item.className].some(
      (value) => String(value || "").toLowerCase().includes(query)
    )
  );
};

export const computeAssignmentStatistics = (termAssignments = []) => ({
  assignments: termAssignments.length,
  teachers: new Set(
    termAssignments.map((item) => item.teacherId).filter(Boolean)
  ).size,
  classSpecific: termAssignments.filter((item) => Boolean(item.classId)).length,
});

export const findDuplicateAssignment = (
  assignments = [],
  { teacherId = "", subjectOfferingId = "", classId = "" } = {}
) => {
  if (!teacherId || !subjectOfferingId) {
    return null;
  }

  return (
    assignments.find((item) => {
      if (
        item.teacherId !== teacherId ||
        item.offeringId !== subjectOfferingId
      ) {
        return false;
      }

      // اختيار "كل الفصول" يتداخل مع أي إسناد موجود لنفس المعلم والمادة.
      if (!classId) {
        return true;
      }

      // إسناد عام موجود بالفعل يغطي الفصل المحدد، أو نفس الفصل مسند مسبقًا.
      return !item.classId || item.classId === classId;
    }) || null
  );
};

export const computeProjectedTeacherCapacity = (
  payload,
  { teacherId, selectedOffering, classId, availableClassCount }
) => {
  const teacherRow = extractList(payload?.teachers || []).find(
    (teacher) =>
      idOf(teacher?.teacherId || teacher?.teacher || teacher?._id) === teacherId
  );

  const currentLoad = Number(teacherRow?.load || 0);
  const capacity = Number(teacherRow?.capacity ?? payload?.slotsPerWeek ?? 0);
  const periodsPerWeek = Number(selectedOffering?.periodsPerWeek || 0);
  const affectedClassCount = classId ? 1 : Math.max(1, availableClassCount);
  const addedLoad = periodsPerWeek * affectedClassCount;
  const projectedLoad = currentLoad + addedLoad;

  return {
    currentLoad: Number.isFinite(currentLoad) ? currentLoad : 0,
    projectedLoad: Number.isFinite(projectedLoad) ? projectedLoad : 0,
    capacity: Number.isFinite(capacity) ? capacity : 0,
    addedLoad: Number.isFinite(addedLoad) ? addedLoad : 0,
  };
};

export const getImportStatusMeta = (status) => {
  switch (status) {
    case "assigned":
      return {
        label: "سيتم الإسناد",
        bgcolor: "rgba(22,134,95,0.10)",
        color: COLORS.green,
      };
    case "skipped":
      return {
        label: "موجود مسبقًا",
        bgcolor: "rgba(183,132,48,0.12)",
        color: COLORS.gold,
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
