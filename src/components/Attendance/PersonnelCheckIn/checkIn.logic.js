export const DATE_LOCALE = "ar-EG-u-nu-latn";

/*
 * «غيابي وأعذاري» lists the last 14 days only (the server's default window),
 * so a button for an older day would open the page with nothing to select.
 */
export const EXCUSE_WINDOW_DAYS = 14;

export const localTodayKey = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const zonedTodayKey = (timeZone = "Asia/Riyadh", now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const read = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${read("year")}-${read("month")}-${read("day")}`;
};

export const extractSettings = (response) => {
  if (!response || response?.status === false) return {};
  const payload = response?.data ?? response;
  return payload?.settings || payload?.school?.settings || payload || {};
};

export const unwrapPage = (response) => {
  if (!response || response?.status === false) {
    return { rows: [], meta: {} };
  }

  // Backend shape:
  // { status, message, data: { data: [...], meta: {...} } }
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) {
    return { rows: payload, meta: {} };
  }

  if (Array.isArray(payload?.data)) {
    return {
      rows: payload.data,
      meta: payload.meta || {},
    };
  }

  return { rows: [], meta: payload?.meta || {} };
};

export const extractRecord = (response, { unwrapNested = false } = {}) => {
  if (!response || response?.status === false) return null;
  const payload = response?.data ?? response;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }
  if (!unwrapNested) return payload;
  const record = payload?.record ?? payload?.attendance ?? payload;
  return record && typeof record === "object" && !Array.isArray(record) ? record : null;
};

export const lateReasonRequiredFrom = (response) => {
  const payload = response?.data ?? response;
  return (
    payload?.lateReasonRequired === true ||
    payload?.record?.lateReasonRequired === true
  );
};

export const normalizeDate = (record) => {
  const source =
    record?.date ||
    record?.attendanceDate ||
    record?.checkInDate ||
    record?.createdAt ||
    "";

  if (!source) return "";
  return String(source).slice(0, 10);
};

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat(DATE_LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

export const formatTime = (value, timeZone) => {
  if (!value) return "—";
  const text = String(value);

  if (/^\d{2}:\d{2}/.test(text)) {
    return text.slice(0, 5);
  }

  const date = new Date(text);
  if (!Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat(DATE_LOCALE, {
      ...(timeZone ? { timeZone } : {}),
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  return text;
};

export const formatMinutes = (value, { duration = false } = {}) => {
  if (value === null || value === undefined || value === "") return "";

  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return "";

  const safeMinutes = Math.max(0, Math.round(minutes));

  if (!duration) return `${safeMinutes} د`;

  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  if (!hours) return `${remainingMinutes} د`;
  if (!remainingMinutes) return `${hours} س`;

  return `${hours} س ${remainingMinutes} د`;
};

export const hasMeasuredValue = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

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

export const lateReasonStatusLabel = (value) =>
  ({
    pending: "بانتظار القرار",
    accepted: "مقبول",
    rejected: "مرفوض",
  }[String(value || "").toLowerCase()] || "—");

export const excusableDate = (date, now = new Date()) => {
  const day = new Date(`${date}T12:00:00`);
  if (Number.isNaN(day.getTime())) return false;
  const earliest = new Date(now);
  earliest.setHours(12, 0, 0, 0);
  earliest.setDate(earliest.getDate() - (EXCUSE_WINDOW_DAYS - 1));
  return day >= earliest;
};

export const resolveConflictCheckIn = (response, today, { nestedRecord = false } = {}) => {
  if (Number(response?.statusCode) !== 409 || !response?.data?.alreadyCheckedIn) {
    return null;
  }
  const source = nestedRecord ? response.data.record || {} : response.data;
  return {
    ...source,
    date: source?.date || today,
  };
};

export const resolveConflictCheckOut = (
  response,
  currentRecord,
  today,
  { nestedRecord = false } = {}
) => {
  if (Number(response?.statusCode) !== 409) return null;
  if (nestedRecord) {
    if (!response?.data?.alreadyCheckedOut && !response?.data?.record?.checkOutAt) {
      return null;
    }
    const existingRecord = response?.data?.record || {};
    return {
      ...currentRecord,
      ...existingRecord,
      date: existingRecord?.date || currentRecord?.date || today,
    };
  }
  if (!response?.data?.checkOutAt) return null;
  return {
    ...currentRecord,
    ...response.data,
    date: response.data.date || currentRecord?.date || today,
  };
};
