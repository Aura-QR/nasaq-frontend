import { getRoleLabel } from "../../../shared/auth/roleLabels.js";

export const COVER_LOAD_FIELDS = [
  ["periodsToday", "حصصه اليوم"],
  ["coversToday", "احتياط اليوم"],
  ["coversThisWeek", "الأسبوع"],
  ["coversThisTerm", "الترم"],
  ["weeklyPeriods", "النصاب"],
];

export const normalizeSupervisorRows = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [payload];
};

export const getSupervisorRecord = (payload) =>
  normalizeSupervisorRows(payload).find(Boolean) ?? null;

export const mergeBoardWithSupervisors = (coverageData, supervisorRecord) => {
  const coverageSupervisors = coverageData?.supervisors ?? null;
  const supervisors = supervisorRecord
    ? {
        ...coverageSupervisors,
        ...supervisorRecord,
        teacherIds:
          supervisorRecord?.teacherIds ??
          coverageSupervisors?.teacherIds ??
          [],
        teacherNames:
          supervisorRecord?.teacherNames ??
          coverageSupervisors?.teacherNames ??
          [],
      }
    : coverageSupervisors;

  return {
    board: {
      ...coverageData,
      supervisors,
    },
    supervisorIds:
      supervisorRecord?.teacherIds ?? coverageSupervisors?.teacherIds ?? [],
    supervisorNotes: String(
      supervisorRecord?.notes ?? coverageSupervisors?.notes ?? ""
    ),
  };
};

export const normalizeActiveTeachers = (payload) => {
  const rows = Array.isArray(payload) ? payload : payload?.data ?? [];
  return rows
    .filter(
      (teacher) =>
        teacher.isActive !== false &&
        teacher.active !== false &&
        !teacher.deletedAt
    )
    .map((teacher) => ({
      id: String(teacher.id || teacher._id || ""),
      name: String(teacher.fullName || teacher.name || "").trim(),
    }));
};

export const computeCoveredRatio = (stats) => {
  if (!stats?.needCover) return 0;
  return Math.round((stats.covered / stats.needCover) * 100);
};

export const adminRoleLabel = (role) =>
  // Only assistants (MANAGER) are offered now; SUPERVISOR is مدير المدرسة and
  // can appear only on cover assigned before that change.
  getRoleLabel(role);

export const splitSuggestions = (suggestions = []) => ({
  // Preserve the server's ranking within each group.
  teachers: suggestions.filter((item) => item.type !== "Admin"),
  admins: suggestions.filter((item) => item.type === "Admin"),
});

export const formatLoadSummary = (load, formatDigits = (v) => String(v)) => {
  if (!load) return "";
  return COVER_LOAD_FIELDS.filter(([field]) => load[field] != null)
    .map(([field, label]) => `${label} ${formatDigits(load[field])}`)
    .join(" · ");
};

export const getHistoryTeacherNames = (row) => {
  const values =
    row?.teacherNames ??
    row?.supervisors?.teacherNames ??
    row?.teachers ??
    [];

  if (!Array.isArray(values)) return [];

  return values
    .map((teacher) =>
      typeof teacher === "string"
        ? teacher
        : teacher?.name || teacher?.fullName || ""
    )
    .filter(Boolean);
};

export const isValidPlannedAbsence = (planned, maxEndDate) =>
  Boolean(
    planned?.teacherId &&
      planned?.date &&
      planned?.dateTo &&
      planned.dateTo >= planned.date &&
      (!maxEndDate || planned.dateTo <= maxEndDate) &&
      planned?.reason?.trim()
  );
