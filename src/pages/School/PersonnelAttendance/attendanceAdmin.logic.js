import { getRoleLabel } from "../../../shared/auth/roleLabels.js";

export const PAGE_LIMIT = 10;

export const pageCardSx = {
  border: "1px solid rgba(36,74,112,0.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream, #FFFCF7)",
  boxShadow: "0 12px 28px rgba(18,47,77,0.06)",
};

export const METHOD_LABELS = { location: "ذاتي", manual: "يدوي" };

export const WEEKDAYS_AR = {
  sunday: "الأحد",
  monday: "الإثنين",
  tuesday: "الثلاثاء",
  wednesday: "الأربعاء",
  thursday: "الخميس",
  friday: "الجمعة",
  saturday: "السبت",
};

export const pct = (value) => (value == null ? "—" : `${value}%`);

export const band = (value) =>
  value == null ? "#708198" : value >= 95 ? "#4f9a7e" : value >= 90 ? "#c9a227" : "#c0533f";

export const attendanceBand = (value) =>
  value == null ? "#708198" : value >= 95 ? "#4f9a7e" : "#a87b12";

export const absenceBand = (value) => (value == null ? "#708198" : "#c0533f");

// Compatibility with the daily endpoint until it exposes absenceRate.
export const dailyAbsenceRate = (stats) => {
  if (stats?.isWorkingDay !== true || stats?.dayEnded !== true) return null;
  if (typeof stats.absenceRate === "number" && Number.isFinite(stats.absenceRate)) {
    return stats.absenceRate;
  }
  const { absent, expected } = stats;
  if (
    !Number.isFinite(absent) ||
    !Number.isFinite(expected) ||
    expected <= 0 ||
    absent < 0 ||
    absent > expected
  ) {
    return null;
  }
  return Math.round((absent / expected) * 1000) / 10;
};

export const localTodayKey = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const localMonthStartKey = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
};

export const zonedDateKey = (timeZone = "Asia/Riyadh", date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${read("year")}-${read("month")}-${read("day")}`;
};

export const zonedMonthStartKey = (timeZone = "Asia/Riyadh", date = new Date()) => {
  const today = zonedDateKey(timeZone, date);
  return `${today.slice(0, 7)}-01`;
};

export const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value?._id || value?.id || "").trim();
  }
  return String(value || "").trim();
};

export const getRecordId = (record) => normalizeId(record);

export const isFailed = (response) =>
  response?.status === false || Number(response?.statusCode) >= 400;

export const extractSettings = (response) => {
  if (!response || response?.status === false) return {};

  let payload = response;
  for (let index = 0; index < 4; index += 1) {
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

  return payload?.settings || payload?.school?.settings || payload || {};
};

export const extractDirectoryList = (response, extraKey = "teachers") => {
  if (!response || response?.status === false) return [];

  let payload = response;

  for (let index = 0; index < 5; index += 1) {
    if (Array.isArray(payload)) return payload;

    if (!payload || typeof payload !== "object") {
      return [];
    }

    const directList =
      payload?.docs ||
      payload?.items ||
      payload?.results ||
      payload?.[extraKey];

    if (Array.isArray(directList)) {
      return directList;
    }

    if (payload?.data !== undefined) {
      payload = payload.data;
      continue;
    }

    break;
  }

  return Array.isArray(payload) ? payload : [];
};

export const extractAttendancePage = (response) => {
  if (!response || response?.status === false) {
    return { rows: [], meta: {} };
  }

  if (Array.isArray(response?.data)) {
    return { rows: response.data, meta: response?.meta || {} };
  }

  const payload = response?.data ?? response;

  if (Array.isArray(payload)) {
    return { rows: payload, meta: {} };
  }

  if (Array.isArray(payload?.data)) {
    return {
      rows: payload.data,
      meta: payload?.meta || response?.meta || {},
    };
  }

  return { rows: [], meta: response?.meta || payload?.meta || {} };
};

export const extractAbsentList = (response, { listKey = "absentTeachers", fallbackToArray = true } = {}) => {
  if (!response || response?.status === false) {
    return {
      items: [],
      isWorkingDay: true,
      message: "",
    };
  }

  const payload =
    response?.data && !Array.isArray(response.data)
      ? response.data
      : response?.data ?? response;

  const items = Array.isArray(payload?.[listKey])
    ? payload[listKey]
    : fallbackToArray && Array.isArray(payload)
      ? payload
      : [];

  return {
    items,
    isWorkingDay: payload?.isWorkingDay !== false,
    message: payload?.message || "",
  };
};

export const extractAttendanceSummary = (response, { totalKey = "totalTeachers" } = {}) => {
  if (!response || response?.status === false) {
    return {
      rows: [],
      overview: null,
      totalCount: 0,
      workingDays: 0,
      dateFrom: "",
      dateTo: "",
    };
  }

  let payload = response;

  for (let index = 0; index < 3; index += 1) {
    if (
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      payload?.data &&
      !Array.isArray(payload.data) &&
      Array.isArray(payload.data?.data)
    ) {
      payload = payload.data;
      continue;
    }
    break;
  }

  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.rows)
        ? payload.rows
        : [];

  return {
    rows,
    overview: payload?.overview ?? null,
    totalCount:
      Number(payload?.[totalKey] ?? payload?.meta?.[totalKey] ?? rows.length) || 0,
    workingDays: Number(payload?.workingDays) || 0,
    dateFrom: payload?.dateFrom || "",
    dateTo: payload?.dateTo || "",
  };
};

export const getTeacherEntity = (record) =>
  record?.teacherId || record?.teacher || record?.teacherProfile || {};

export const getTeacherName = (recordOrTeacher) => {
  const teacher =
    recordOrTeacher?.teacherId ||
    recordOrTeacher?.teacher ||
    recordOrTeacher;

  return (
    teacher?.name ||
    teacher?.fullName ||
    teacher?.username ||
    [teacher?.firstName, teacher?.fatherName, teacher?.familyName]
      .filter(Boolean)
      .join(" ") ||
    "معلم"
  );
};

export const getStaffEntity = (record) => record || {};

export const getStaffName = (recordOrStaff) =>
  recordOrStaff?.name ||
  recordOrStaff?.username ||
  recordOrStaff?.fullName ||
  recordOrStaff?.email ||
  "إداري / مشرف";

export const getStaffId = (item) =>
  normalizeId(item?.staffId || item?.staff || item?._id || item?.id || "");

export const roleLabel = (role, jobLabel) => {
  const value = String(role || "").toUpperCase();
  // Service staff — a guard — read as their job when the school entered one.
  if (value === "STAFF") return jobLabel || getRoleLabel(value);
  return getRoleLabel(role) || "—";
};

export const getRecordedByName = (record) => {
  const actor = record?.recordedBy;
  if (!actor) return "—";
  if (typeof actor === "string") return "إدارة المدرسة";
  return actor?.name || actor?.fullName || actor?.email || "إدارة المدرسة";
};

export const normalizeRecordDate = (record) =>
  String(
    record?.date ||
      record?.attendanceDate ||
      record?.checkInDate ||
      record?.createdAt ||
      ""
  ).slice(0, 10);

export const formatTime = (value, timeZone = "Asia/Riyadh") => {
  if (!value) return "—";
  const text = String(value);
  if (/^\d{2}:\d{2}/.test(text)) return text.slice(0, 5);

  const date = new Date(text);
  if (!Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }
  return text;
};

export const formatTimeForInput = (value, timeZone = "Asia/Riyadh") => {
  if (!value) return "";

  const text = String(value);
  if (/^\d{2}:\d{2}/.test(text)) return text.slice(0, 5);

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
};

export const zonedLocalToIso = (date, time, timeZone = "Asia/Riyadh") => {
  if (!date || !time) return "";

  const [year, month, day] = String(date).split("-").map(Number);
  const [hour, minute, second = 0] = String(time).split(":").map(Number);

  if (![year, month, day, hour, minute].every(Number.isFinite)) return "";

  const desiredUtc = Date.UTC(year, month - 1, day, hour, minute, second || 0);

  const getOffset = (timestamp) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(timestamp));

    const read = (type) =>
      Number(parts.find((part) => part.type === type)?.value || 0);

    const asUtc = Date.UTC(
      read("year"),
      read("month") - 1,
      read("day"),
      read("hour"),
      read("minute"),
      read("second")
    );

    return asUtc - timestamp;
  };

  let result = desiredUtc - getOffset(desiredUtc);
  result = desiredUtc - getOffset(result);
  return new Date(result).toISOString();
};

export const formatMinutes = (value, { duration = false } = {}) => {
  if (value === null || value === undefined || value === "") return "—";

  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return "—";

  if (!duration) return `${Math.max(0, Math.round(minutes))} د`;

  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  if (!hours) return `${remainingMinutes} د`;
  if (!remainingMinutes) return `${hours} س`;

  return `${hours} س ${remainingMinutes} د`;
};

export const getVerification = (record) => ({
  gps: Boolean(record?.verification?.gps),
  network: Boolean(record?.verification?.network),
});

export const verificationLabel = (value) => {
  if (!value) return "—";
  const gps = Boolean(value?.gps);
  const network = Boolean(value?.network);
  if (gps && network) return "GPS + شبكة";
  if (gps) return "GPS فقط";
  if (network) return "شبكة فقط";
  return "غير متحقق";
};

export const hasEarlyLeaveBreakdown = (row) =>
  row?.daysLeftEarlyApproved != null &&
  row?.daysLeftEarlyUnapproved != null;

export const hasEarlyLeaveMinutesBreakdown = (row) =>
  row?.earlyLeaveMinutesApproved != null &&
  row?.earlyLeaveMinutesUnapproved != null;

export const isValidSchoolLocation = (location) => {
  const latitude = Number(location?.lat);
  const longitude = Number(location?.lng);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return false;
  }

  const insideValidRange =
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  return insideValidRange && !(latitude === 0 && longitude === 0);
};

export const filterVisibleRecords = (records, filter, targetDate) => {
  if (filter === "weak") {
    return records.filter((record) => {
      if (record?.method === "manual") return false;
      const { gps, network } = getVerification(record);
      return gps !== network;
    });
  }

  if (filter === "today") {
    return records.filter((record) => normalizeRecordDate(record) === targetDate);
  }

  return records;
};

export const computeTeacherSummaryTotals = (summaryRows) =>
  summaryRows.reduce(
    (totals, row) => ({
      daysPresent: totals.daysPresent + (Number(row?.daysPresent) || 0),
      daysAbsent: totals.daysAbsent + (Number(row?.daysAbsent) || 0),
      daysAbsentExcused:
        totals.daysAbsentExcused + (Number(row?.daysAbsentExcused) || 0),
      daysAbsentUnexcused:
        totals.daysAbsentUnexcused + (Number(row?.daysAbsentUnexcused) || 0),
      totalLateMinutes:
        totals.totalLateMinutes + (Number(row?.totalLateMinutes) || 0),
      daysLate: totals.daysLate + (Number(row?.daysLate) || 0),
      daysLeftEarly: totals.daysLeftEarly + (Number(row?.daysLeftEarly) || 0),
      daysLeftEarlyApproved:
        totals.daysLeftEarlyApproved + (Number(row?.daysLeftEarlyApproved) || 0),
      daysLeftEarlyUnapproved:
        totals.daysLeftEarlyUnapproved +
        (Number(row?.daysLeftEarlyUnapproved) || 0),
      totalEarlyLeaveMinutes:
        totals.totalEarlyLeaveMinutes +
        (Number(row?.totalEarlyLeaveMinutes) || 0),
      earlyLeaveMinutesApproved:
        totals.earlyLeaveMinutesApproved +
        (Number(row?.earlyLeaveMinutesApproved) || 0),
      earlyLeaveMinutesUnapproved:
        totals.earlyLeaveMinutesUnapproved +
        (Number(row?.earlyLeaveMinutesUnapproved) || 0),
      daysMissingCheckOut:
        totals.daysMissingCheckOut + (Number(row?.daysMissingCheckOut) || 0),
    }),
    {
      daysPresent: 0,
      daysAbsent: 0,
      daysAbsentExcused: 0,
      daysAbsentUnexcused: 0,
      totalLateMinutes: 0,
      daysLate: 0,
      daysLeftEarly: 0,
      daysLeftEarlyApproved: 0,
      daysLeftEarlyUnapproved: 0,
      totalEarlyLeaveMinutes: 0,
      earlyLeaveMinutesApproved: 0,
      earlyLeaveMinutesUnapproved: 0,
      daysMissingCheckOut: 0,
    }
  );

export const computeStaffSummaryTotals = (summaryRows) =>
  summaryRows.reduce(
    (totals, row) => ({
      daysPresent: totals.daysPresent + (Number(row?.daysPresent) || 0),
      daysAbsent: totals.daysAbsent + (Number(row?.daysAbsent) || 0),
      daysExcused: totals.daysExcused + (Number(row?.daysExcused) || 0),
      daysLate: totals.daysLate + (Number(row?.daysLate) || 0),
      daysLeftEarly: totals.daysLeftEarly + (Number(row?.daysLeftEarly) || 0),
      daysMissingCheckOut:
        totals.daysMissingCheckOut + (Number(row?.daysMissingCheckOut) || 0),
    }),
    {
      daysPresent: 0,
      daysAbsent: 0,
      daysExcused: 0,
      daysLate: 0,
      daysLeftEarly: 0,
      daysMissingCheckOut: 0,
    }
  );

export const sortTeacherSummaryRows = (summaryRows, summarySort, tableTeacher) => {
  const { key, direction } = summarySort;
  const sign = direction === "desc" ? -1 : 1;

  return summaryRows
    .filter((row) => !tableTeacher || normalizeId(row.teacherId) === tableTeacher)
    .sort((a, b) => {
      if (key === "teacherName") {
        return (
          sign *
          String(a?.teacherName || "").localeCompare(
            String(b?.teacherName || ""),
            "ar"
          )
        );
      }
      if (a?.[key] == null) return b?.[key] == null ? 0 : 1;
      if (b?.[key] == null) return -1;
      return sign * ((Number(a?.[key]) || 0) - (Number(b?.[key]) || 0));
    });
};

export const buildEditAttendancePayload = (selectedRecord, editForm, timezone) => {
  const recordDate = normalizeRecordDate(selectedRecord);
  const originalCheckInAt = formatTimeForInput(selectedRecord?.checkInAt, timezone);
  const originalCheckOutAt = formatTimeForInput(selectedRecord?.checkOutAt, timezone);
  const payload = {
    notes: editForm.notes,
  };

  if (editForm.checkInAt !== originalCheckInAt) {
    payload.checkInAt = zonedLocalToIso(recordDate, editForm.checkInAt, timezone);
  }

  if (editForm.checkOutAt && editForm.checkOutAt !== originalCheckOutAt) {
    payload.checkOutAt = zonedLocalToIso(recordDate, editForm.checkOutAt, timezone);
  }

  return payload;
};
