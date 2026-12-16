export const SUBSCRIPTION_STATUS_META = Object.freeze({
  pending: Object.freeze({
    label: "طلب جديد",
    color: "#d3a44f",
    textColor: "#8f6419",
    bg: "rgba(211, 164, 79, 0.16)",
    border: "rgba(211, 164, 79, 0.42)",
  }),
  trialing: Object.freeze({
    label: "تجربة",
    color: "#2563eb",
    textColor: "#1d4ed8",
    bg: "rgba(37, 99, 235, 0.12)",
    border: "rgba(37, 99, 235, 0.30)",
  }),
  active: Object.freeze({
    label: "مفعّلة",
    color: "#29734a",
    textColor: "#1f5e3c",
    bg: "rgba(116, 201, 154, 0.20)",
    border: "rgba(41, 115, 74, 0.30)",
  }),
  expired: Object.freeze({
    label: "منتهية",
    color: "#64748b",
    textColor: "#475569",
    bg: "rgba(100, 116, 139, 0.14)",
    border: "rgba(100, 116, 139, 0.28)",
  }),
  suspended: Object.freeze({
    label: "موقوفة",
    color: "#c94f4f",
    textColor: "#a43838",
    bg: "rgba(201, 79, 79, 0.13)",
    border: "rgba(201, 79, 79, 0.30)",
  }),
  rejected: Object.freeze({
    label: "مرفوضة",
    color: "#374151",
    textColor: "#1f2937",
    bg: "rgba(55, 65, 81, 0.14)",
    border: "rgba(55, 65, 81, 0.30)",
  }),
});

const FALLBACK_STATUS_META = Object.freeze({
  color: "#64748b",
  textColor: "#475569",
  bg: "rgba(100, 116, 139, 0.14)",
  border: "rgba(100, 116, 139, 0.28)",
});

export const EXPIRING_SOON_TAG_STYLE = Object.freeze({
  color: "#d97706",
  textColor: "#b45309",
  bg: "rgba(245, 158, 11, 0.14)",
  border: "rgba(245, 158, 11, 0.35)",
});

export const BLOCKED_SCHOOL_CODES = Object.freeze([
  "SCHOOL_PENDING",
  "SCHOOL_EXPIRED",
  "SCHOOL_SUSPENDED",
  "SCHOOL_REJECTED",
]);

const BLOCKED_SCHOOL_CODE_SET = new Set(BLOCKED_SCHOOL_CODES);

export const isBlockedSchoolCode = (code) =>
  BLOCKED_SCHOOL_CODE_SET.has(String(code || "").trim().toUpperCase());

export const getSubscriptionStatusMeta = (status) => {
  const raw = status === null || status === undefined ? "" : String(status).trim();
  const normalized = raw.toLowerCase();

  if (normalized && SUBSCRIPTION_STATUS_META[normalized]) {
    return {
      status: normalized,
      ...SUBSCRIPTION_STATUS_META[normalized],
    };
  }

  return {
    status: raw,
    label: raw,
    ...FALLBACK_STATUS_META,
  };
};

export const getSubscriptionStatusLabel = (status) =>
  getSubscriptionStatusMeta(status).label;

export const getSubscriptionStatusColor = (status) =>
  getSubscriptionStatusMeta(status).color;

export const isExpiringSoon = (status, daysLeft, threshold = 30) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (normalized !== "trialing" && normalized !== "active") {
    return false;
  }

  if (daysLeft === null || daysLeft === undefined || daysLeft === "") {
    return false;
  }

  const numericDays = Number(daysLeft);
  return Number.isFinite(numericDays) && numericDays >= 0 && numericDays <= threshold;
};

export const getExpiringSoonLabel = (daysLeft) => {
  const numericDays = Math.max(0, Math.floor(Number(daysLeft)));
  return `تنتهي خلال ${numericDays} يومًا`;
};

export const shouldShowSchoolExpiryBanner = (daysLeft) => {
  if (daysLeft === null || daysLeft === undefined || daysLeft === "") {
    return false;
  }
  const numericDays = Number(daysLeft);
  return Number.isFinite(numericDays) && numericDays >= 0 && numericDays <= 14;
};

export const SUBSCRIPTION_HISTORY_LABELS = Object.freeze({
  registered: "قُدّم الطلب",
  approved: "تم القبول",
  rejected: "رُفض",
  renewed: "تم التجديد",
  suspended: "أُوقفت",
  reactivated: "أُعيد تفعيلها",
  expired: "انتهى الاشتراك",
  edited: "تعديل",
});

export const getSubscriptionHistoryActionLabel = (action) => {
  const raw = String(action || "").trim();
  const normalized = raw.toLowerCase();
  return SUBSCRIPTION_HISTORY_LABELS[normalized] || raw;
};

export const normalizeWhatsAppNumber = (phone) => {
  if (phone === null || phone === undefined) {
    return "";
  }

  const digitsOnly = String(phone).replace(/[^\d]/g, "");
  if (!digitsOnly) {
    return "";
  }

  const withoutLeadingZeros = digitsOnly.replace(/^0+/, "");
  if (!withoutLeadingZeros) {
    return "";
  }

  if (withoutLeadingZeros.startsWith("5")) {
    return `966${withoutLeadingZeros}`;
  }

  return withoutLeadingZeros;
};

export const getWhatsAppUrl = (phone) => {
  const normalized = normalizeWhatsAppNumber(phone);
  return normalized ? `https://wa.me/${normalized}` : "";
};

export const END_DATE_QUICK_PRESETS = Object.freeze([
  Object.freeze({ key: "two_weeks", label: "أسبوعان", days: 14 }),
  Object.freeze({ key: "one_month", label: "شهر", months: 1 }),
  Object.freeze({ key: "three_months", label: "3 أشهر", months: 3 }),
  Object.freeze({ key: "semester", label: "فصل دراسي", months: 4 }),
  Object.freeze({ key: "one_year", label: "سنة", months: 12 }),
]);

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad2 = (value) => String(value).padStart(2, "0");

export const toRiyadhYmd = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (YMD_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback below if ICU timezone data is unavailable.
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const addDaysToYmd = (ymd, days) => {
  const match = YMD_PATTERN.exec(ymd);
  if (!match) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
};

const addMonthsToYmd = (ymd, months) => {
  const match = YMD_PATTERN.exec(ymd);
  if (!match) return "";
  const startYear = Number(match[1]);
  const startMonthIndex = Number(match[2]) - 1;
  const startDay = Number(match[3]);

  const totalMonths = startMonthIndex + months;
  const targetYear = startYear + Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(startDay, daysInTargetMonth);

  return `${targetYear}-${pad2(targetMonthIndex + 1)}-${pad2(clampedDay)}`;
};

export const calculateQuickEndDate = ({
  preset,
  currentEndsAt = null,
  isRenewal = false,
  today = new Date(),
}) => {
  const todayYmd = toRiyadhYmd(today);
  if (!todayYmd || !preset) {
    return "";
  }

  const presetObj =
    typeof preset === "string"
      ? END_DATE_QUICK_PRESETS.find((item) => item.key === preset)
      : preset;

  if (!presetObj) {
    return "";
  }

  let baseYmd = todayYmd;

  if (isRenewal && currentEndsAt) {
    const currentYmd = toRiyadhYmd(currentEndsAt);
    if (currentYmd && currentYmd > todayYmd) {
      baseYmd = currentYmd;
    }
  }

  if (typeof presetObj.days === "number") {
    return addDaysToYmd(baseYmd, presetObj.days);
  }

  if (typeof presetObj.months === "number") {
    return addMonthsToYmd(baseYmd, presetObj.months);
  }

  return baseYmd;
};

export const isEndDateInPast = (endsAt, today = new Date()) => {
  if (!endsAt) {
    return false;
  }

  if (typeof endsAt === "string" && YMD_PATTERN.test(endsAt.trim())) {
    const todayYmd = toRiyadhYmd(today);
    return Boolean(todayYmd && endsAt.trim() < todayYmd);
  }

  const endDate = endsAt instanceof Date ? endsAt : new Date(endsAt);
  const nowDate = today instanceof Date ? today : new Date(today);
  if (Number.isNaN(endDate.getTime()) || Number.isNaN(nowDate.getTime())) {
    return false;
  }

  return endDate.getTime() <= nowDate.getTime();
};

export const formatGregorianDate = (value, emptyFallback = "—") => {
  if (!value) {
    return emptyFallback;
  }

  const ymd = toRiyadhYmd(value);
  const match = YMD_PATTERN.exec(ymd);
  if (!match) {
    return String(value);
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
};

export const formatGregorianDateTime = (value, emptyFallback = "—") => {
  if (!value) {
    return emptyFallback;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const datePart = formatGregorianDate(date, emptyFallback);

  try {
    const timePart = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);

    return `${datePart} — ${timePart}`;
  } catch {
    return `${datePart} — ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }
};
