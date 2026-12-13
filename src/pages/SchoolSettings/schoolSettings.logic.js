export const DEFAULT_PASSING_GRADE = 50;
export const DEFAULT_PERIODS_PER_DAY = 7;
export const QUICK_VALUES = [40, 50, 60, 70];

export const WEEK_DAYS = [
  { day: "sunday", label: "الأحد" },
  { day: "monday", label: "الاثنين" },
  { day: "tuesday", label: "الثلاثاء" },
  { day: "wednesday", label: "الأربعاء" },
  { day: "thursday", label: "الخميس" },
  { day: "friday", label: "الجمعة" },
  { day: "saturday", label: "السبت" },
];

export const pageCardSx = {
  border: "1px solid rgba(36,74,112,0.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream)",
  boxShadow: "0 10px 24px rgba(18,47,77,0.055)",
};

export const unwrapResponse = (response) =>
  response?.data?.data ?? response?.data ?? response;

export const extractSettings = (response) => {
  const payload = unwrapResponse(response) || {};

  return payload?.settings || payload?.school?.settings || payload;
};

export const normalizePassingGrade = (value) => {
  const numberValue = Number(value);

  return Number.isFinite(numberValue)
    ? Math.min(100, Math.max(0, numberValue))
    : DEFAULT_PASSING_GRADE;
};

export const isValidPassingGrade = (value) =>
  Number.isFinite(value) && value >= 0 && value <= 100;

export const normalizeWorkStartTime = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = String(value).trim();

  if (!stringValue) {
    return "";
  }

  // GET may return HH:mm, HH:mm:ss, or a full ISO value.
  const directTimeMatch = stringValue.match(/^(\d{2}):(\d{2})/);

  if (directTimeMatch) {
    return `${directTimeMatch[1]}:${directTimeMatch[2]}`;
  }

  const isoTimeMatch = stringValue.match(/T(\d{2}):(\d{2})/);

  if (isoTimeMatch) {
    return `${isoTimeMatch[1]}:${isoTimeMatch[2]}`;
  }

  return "";
};

export const isValidWorkStartTime = (value) =>
  value === "" || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export const normalizePeriodsPerDay = (value) => {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    return DEFAULT_PERIODS_PER_DAY;
  }

  return Math.min(10, Math.max(1, Math.round(numberValue)));
};

export const isValidPeriodsPerDay = (value) =>
  Number.isInteger(value) && value >= 1 && value <= 10;

export const createDefaultWorkSchedule = (
  workStartTime = "07:00",
  periodsPerDay = DEFAULT_PERIODS_PER_DAY
) => {
  const startTime = normalizeWorkStartTime(workStartTime) || "07:00";
  const defaultPeriodsPerDay = normalizePeriodsPerDay(periodsPerDay);

  return WEEK_DAYS.map(({ day }) => {
    const isWorkingDay = !["friday", "saturday"].includes(day);

    return {
      day,
      isWorkingDay,
      startTime: isWorkingDay ? startTime : null,
      endTime: isWorkingDay ? "14:00" : null,
      periodsPerDay: isWorkingDay ? defaultPeriodsPerDay : null,
    };
  });
};

export const normalizeWorkSchedule = (
  value,
  fallbackStartTime = "07:00",
  fallbackPeriodsPerDay = DEFAULT_PERIODS_PER_DAY
) => {
  const defaultPeriodsPerDay = normalizePeriodsPerDay(fallbackPeriodsPerDay);

  if (!Array.isArray(value) || !value.length) {
    return createDefaultWorkSchedule(fallbackStartTime, defaultPeriodsPerDay);
  }

  const byDay = new Map(
    value
      .map((item) => [
        String(item?.day || "")
          .trim()
          .toLowerCase(),
        item,
      ])
      .filter(([day]) => day)
  );

  return WEEK_DAYS.map(({ day }) => {
    const item = byDay.get(day);

    if (!item) {
      return {
        day,
        isWorkingDay: false,
        startTime: null,
        endTime: null,
        periodsPerDay: null,
      };
    }

    const isWorkingDay = Boolean(item?.isWorkingDay);

    return {
      day,
      isWorkingDay,
      startTime: isWorkingDay
        ? normalizeWorkStartTime(item?.startTime) || null
        : null,
      endTime: isWorkingDay
        ? normalizeWorkStartTime(item?.endTime) || null
        : null,
      periodsPerDay: isWorkingDay
        ? normalizePeriodsPerDay(item?.periodsPerDay ?? defaultPeriodsPerDay)
        : null,
    };
  });
};

export const sameWorkSchedule = (first, second) =>
  JSON.stringify(normalizeWorkSchedule(first)) ===
  JSON.stringify(normalizeWorkSchedule(second));

export const getFirstWorkingStartTime = (workSchedule, fallback = "") => {
  const firstWorkingDay = normalizeWorkSchedule(workSchedule, fallback).find(
    (item) => item.isWorkingDay && item.startTime
  );

  return (
    firstWorkingDay?.startTime || normalizeWorkStartTime(fallback) || ""
  );
};

export const validateWorkSchedule = (workSchedule) => {
  const normalized = normalizeWorkSchedule(workSchedule);

  const workingDays = normalized.filter((item) => item.isWorkingDay);

  if (!workingDays.length) {
    return "يجب تحديد يوم عمل واحد على الأقل";
  }

  for (const item of workingDays) {
    const dayLabel =
      WEEK_DAYS.find((day) => day.day === item.day)?.label || item.day;

    if (!isValidPeriodsPerDay(Number(item.periodsPerDay))) {
      return `عدد حصص ${dayLabel} يجب أن يكون رقمًا صحيحًا من 1 إلى 10`;
    }

    if (
      !item.startTime ||
      !item.endTime ||
      !isValidWorkStartTime(item.startTime) ||
      !isValidWorkStartTime(item.endTime)
    ) {
      return `حددي وقت بداية ونهاية صحيحين ليوم ${dayLabel}`;
    }

    if (item.startTime >= item.endTime) {
      return `وقت نهاية دوام ${dayLabel} يجب أن يكون بعد وقت البداية`;
    }
  }

  return "";
};

export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const getResponseError = (response, fallback) =>
  response?.message || response?.error || response?.data?.message || fallback;

export const getLoadErrorMessage = (error) => {
  const status = error?.response?.status;
  const message = getErrorMessage(error, "تعذر تحميل إعدادات المدرسة");

  if (status === 404 || String(message).toLowerCase().includes("cannot get")) {
    return "إعدادات المدرسة غير مفعلة في نسخة الباك الحالية. يتم عرض القيمة الافتراضية 50 مؤقتًا لحين إضافة الـ Endpoint.";
  }

  return message;
};

export const findArray = (source) => {
  const candidates = [
    source,
    source?.data,
    source?.data?.data,
    source?.nationalities,
    source?.items,
    source?.results,
    source?.data?.nationalities,
    source?.data?.items,
    source?.data?.results,
    source?.data?.data?.nationalities,
    source?.data?.data?.items,
    source?.data?.data?.results,
  ];

  return candidates.find(Array.isArray) || [];
};

export const normalizeNationalityCode = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    return normalizeNationalityCode(
      value?.code ??
        value?.nationalityCode ??
        value?.countryCode ??
        value?.alpha2 ??
        value?.iso2 ??
        value?.value ??
        value?.id
    );
  }

  return String(value).trim().toUpperCase();
};

export const normalizeNationalityOption = (item) => {
  if (item === null || item === undefined) {
    return null;
  }

  if (typeof item === "string") {
    const code = normalizeNationalityCode(item);

    return code ? { code, label: code } : null;
  }

  const code = normalizeNationalityCode(item);

  if (!code) {
    return null;
  }

  const label =
    item?.nameAr ??
    item?.name_ar ??
    item?.arabicName ??
    item?.labelAr ??
    item?.label_ar ??
    item?.nationalityAr ??
    item?.nationality_ar ??
    item?.name ??
    item?.label ??
    item?.englishName ??
    item?.nationality ??
    code;

  return {
    code,
    label: String(label || code).trim(),
  };
};

export const extractNationalityOptions = (response) => {
  let items = findArray(response);

  if (!items.length) {
    const payload = unwrapResponse(response);

    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      const mappingCandidate =
        payload?.nationalities &&
        typeof payload.nationalities === "object" &&
        !Array.isArray(payload.nationalities)
          ? payload.nationalities
          : null;

      if (mappingCandidate) {
        items = Object.entries(mappingCandidate).map(([code, label]) => ({
          code,
          label,
        }));
      }
    }
  }

  const map = new Map();

  items.forEach((item) => {
    const option = normalizeNationalityOption(item);

    if (option?.code && !map.has(option.code)) {
      map.set(option.code, option);
    }
  });

  return Array.from(map.values()).sort((a, b) =>
    a.label.localeCompare(b.label, "ar")
  );
};

export const normalizeNationalityCodes = (values) => {
  if (!Array.isArray(values)) {
    return [];
  }

  return Array.from(
    new Set(values.map(normalizeNationalityCode).filter(Boolean))
  ).sort();
};

export const sameStringArray = (a, b) => {
  const first = normalizeNationalityCodes(a);
  const second = normalizeNationalityCodes(b);

  return (
    first.length === second.length &&
    first.every((value, index) => value === second[index])
  );
};

export const getLocalNationalities = (settings) =>
  normalizeNationalityCodes(
    settings?.localNationalities ?? settings?.localNationalityCodes ?? []
  );

export const normalizeCoordinate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
};

export const isValidAttendanceLocation = (latValue, lngValue) => {
  const latitude = normalizeCoordinate(latValue);
  const longitude = normalizeCoordinate(lngValue);

  if (latitude === null || longitude === null) {
    return false;
  }

  const insideValidRange =
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  return insideValidRange && !(latitude === 0 && longitude === 0);
};

export const normalizeNetworkIps = (value) =>
  Array.from(
    new Set(
      (Array.isArray(value) ? value : [])
        .map((item) => String(item || "").trim())
        .filter(Boolean)
    )
  );

export const sameNetworkIps = (first, second) => {
  const a = normalizeNetworkIps(first).sort();
  const b = normalizeNetworkIps(second).sort();
  return a.length === b.length && a.every((value, index) => value === b[index]);
};

export const sameAttendanceLocation = (
  firstLat,
  firstLng,
  secondLat,
  secondLng
) => {
  const firstIsValid = isValidAttendanceLocation(firstLat, firstLng);
  const secondIsValid = isValidAttendanceLocation(secondLat, secondLng);

  if (!firstIsValid && !secondIsValid) return true;
  if (firstIsValid !== secondIsValid) return false;

  return (
    Number(firstLat) === Number(secondLat) &&
    Number(firstLng) === Number(secondLng)
  );
};

export const createInitialSchoolSettings = () => ({
  defaultPassingGrade: DEFAULT_PASSING_GRADE,
  periodsPerDay: DEFAULT_PERIODS_PER_DAY,
  workStartTime: "",
  workSchedule: createDefaultWorkSchedule(),
  timezone: "Asia/Riyadh",
  locationLat: "",
  locationLng: "",
  checkInRadiusMeters: 150,
  schoolNetworkIps: [],
  localNationalities: [],
});

export const buildSchoolSettingsUpdatePayload = ({
  defaultPassingGrade,
  localNationalities,
  canEditAttendanceSettings,
  periodsPerDay,
  workSchedule,
  workStartTime,
  timezone,
  checkInRadiusMeters,
  schoolNetworkIps,
  hasValidLocation,
  locationLat,
  locationLng,
}) => ({
  defaultPassingGrade,
  localNationalities,
  ...(canEditAttendanceSettings
    ? {
        periodsPerDay,
        workSchedule,
        // Compatibility shim for older attendance logic.
        workStartTime: workStartTime || null,
        timezone,
        checkInRadiusMeters,
        schoolNetworkIps,
        ...(hasValidLocation
          ? {
              location: {
                lat: locationLat,
                lng: locationLng,
              },
            }
          : {}),
      }
    : {}),
});
