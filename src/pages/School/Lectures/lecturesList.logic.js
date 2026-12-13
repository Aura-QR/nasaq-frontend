export const SUBJECT_TONES = [
  { bg: "#EEF5FF", border: "#CFE2F7", accent: "#4E8DCC" },
  { bg: "#EAF8F1", border: "#CBEBDD", accent: "#43A978" },
  { bg: "#F3EFFF", border: "#DED5FA", accent: "#8068C9" },
  { bg: "#FFF5E8", border: "#F1DDBE", accent: "#D39A3F" },
  { bg: "#FFF0EF", border: "#F3D1CF", accent: "#D76760" },
];

export const getArray = (value) => (Array.isArray(value) ? value : []);

export const getId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }

  return String(value || "").trim();
};

export const normalizeDay = (value) => String(value || "").trim().toLowerCase();

export const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? response;

export const getStageIdFromClass = (item) =>
  getId(
    item?.stageId ||
      item?.stage ||
      item?.gradeLevelId?.stageId ||
      item?.gradeLevelId?.stage ||
      item?.gradeLevel?.stageId ||
      item?.gradeLevel?.stage
  );

export const getSchoolSettingsData = (response) => {
  const payload = unwrapData(response);
  return payload?.settings || payload || {};
};

export const getDayPeriodCount = ({ dayId, stagePeriods, schoolSettings }) => {
  const base = Number(schoolSettings?.periodsPerDay) || 8;
  const schedule = Array.isArray(schoolSettings?.workSchedule)
    ? schoolSettings.workSchedule
    : [];
  const daySetting = schedule.find(
    (item) => normalizeDay(item?.dayOfWeek || item?.day) === normalizeDay(dayId)
  );
  const working = daySetting?.isWorkingDay !== false;
  if (!working) return 0;

  const schoolDay = Number(daySetting?.periodsPerDay) || base;
  if (!stagePeriods) return schoolDay;
  if (schoolDay === base) return stagePeriods;

  return Math.max(
    1,
    Math.min(stagePeriods, Math.floor((stagePeriods * schoolDay) / base))
  );
};

export const computeEffectivePeriodsPerDay = (selectedStage, schoolSettings) => {
  const stageValue = Number(selectedStage?.periodsPerDay);
  if (Number.isInteger(stageValue) && stageValue >= 1 && stageValue <= 20) {
    return stageValue;
  }
  const schoolValue = Number(schoolSettings?.periodsPerDay);
  return Number.isInteger(schoolValue) && schoolValue >= 1
    ? Math.min(20, schoolValue)
    : 8;
};

export const computeDayPeriodCounts = (days, selectedStage, schoolSettings) => {
  const stageValue = Number(selectedStage?.periodsPerDay);
  const stagePeriods =
    Number.isInteger(stageValue) && stageValue >= 1
      ? Math.min(20, stageValue)
      : null;

  return Object.fromEntries(
    days.map((day) => [
      normalizeDay(day.id),
      getDayPeriodCount({ dayId: day.id, stagePeriods, schoolSettings }),
    ])
  );
};

export const getEntityName = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  return value.name || value.title || value.label || "";
};

export const extractList = (response) => {
  const payload = unwrapData(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  return (
    [
      payload?.docs,
      payload?.items,
      payload?.results,
      payload?.records,
      payload?.classes,
      payload?.terms,
      payload?.data,
    ].find(Array.isArray) || []
  );
};

export const getAcademicYear = (item) =>
  item?.academicYearId || item?.academicYear || null;

export const mapTermOption = (item) => ({
  value: getId(item),
  label: item?.name || `الترم ${item?.order || ""}`,
  order: Number(item?.order) || 0,
  status: item?.status || "",
});

export const extractAcademicYears = (response) => {
  const payload = unwrapData(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  return (
    [
      payload?.docs,
      payload?.items,
      payload?.results,
      payload?.records,
      payload?.academicYears,
      payload?.years,
      payload?.data,
    ].find(Array.isArray) || []
  );
};

export const getAcademicYearLabel = (item) =>
  item?.name || item?.title || item?.label || "سنة دراسية";

export const getBucketCount = (value) => {
  if (Array.isArray(value)) {
    return value.length;
  }

  if (value && typeof value === "object") {
    const nested = [
      value?.items,
      value?.docs,
      value?.results,
      value?.records,
    ].find(Array.isArray);

    if (nested) {
      return nested.length;
    }
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
};

export const computeCopySummary = (copyResult) => {
  const data = copyResult && typeof copyResult === "object" ? copyResult : {};

  return {
    created: getBucketCount(data?.created),
    unresolved: getBucketCount(data?.unresolved),
    needsTeacher: getBucketCount(data?.needsTeacher),
    teacherConflict: getBucketCount(data?.teacherConflict),
  };
};

export const getLectureClass = (item) =>
  item?.class ||
  (item?.classId && typeof item.classId === "object" ? item.classId : null);

export const getLectureTeacher = (item) =>
  item?.teacher ||
  (item?.teacherId && typeof item.teacherId === "object"
    ? item.teacherId
    : null);

export const getLectureOffering = (item) =>
  (item?.subjectOfferingId && typeof item.subjectOfferingId === "object"
    ? item.subjectOfferingId
    : null) ||
  (item?.subjectOffering && typeof item.subjectOffering === "object"
    ? item.subjectOffering
    : null);

export const getLectureSubject = (item) => {
  const offering = getLectureOffering(item);

  return (
    item?.subject ||
    (item?.subjectId && typeof item.subjectId === "object"
      ? item.subjectId
      : null) ||
    offering?.subjectId ||
    offering?.subject ||
    offering?.subjectDetails ||
    (offering?.subjectName || offering?.name ? offering : null)
  );
};

export const getClassLabel = (item) => {
  if (!item) {
    return "";
  }

  // الصفحة أصلًا تعرض فصول السنة الدراسية الحالية فقط،
  // لذلك لا نعرض academicYearId حتى لا يظهر ObjectId للمستخدم.
  const gender =
    item?.gender === "male"
      ? "بنين"
      : item?.gender === "female"
        ? "بنات"
        : "";

  const rawClassName = String(
    item?.name || item?.title || item?.label || ""
  ).trim();

  // بعض أسماء الفصول تأتي مثل: "أولى متوسط/بنات".
  // نحذف نوع الطلاب من الاسم ثم نضيفه مرة واحدة بشكل واضح في النهاية.
  const className = rawClassName
    .replace(/\s*[/|\-–—]\s*(بنين|بنات)\s*$/u, "")
    .trim();

  const roomNumber = String(item?.roomNumber || "").trim();

  const roomLabel =
    roomNumber && roomNumber !== className && !className.includes(roomNumber)
      ? `فصل ${roomNumber}`
      : "";

  return (
    [className, roomLabel, gender]
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(" - ") || "الفصل المختار"
  );
};

export const mapLectures = (
  data = [],
  { getArabicDays = (d) => d, getLectureOrder = (s) => s } = {}
) =>
  getArray(data).map((item) => {
    const classData = getLectureClass(item);
    const teacherData = getLectureTeacher(item);
    const offeringData = getLectureOffering(item);
    const subjectData = getLectureSubject(item);

    const subjectName =
      subjectData?.subjectName ||
      subjectData?.name ||
      offeringData?.subjectName ||
      item?.subjectName ||
      "مادة غير محددة";

    const subjectCode =
      subjectData?.subjectCode ||
      subjectData?.code ||
      offeringData?.subjectCode ||
      item?.subjectCode ||
      "";

    const academicYear =
      getEntityName(classData?.academicYear) ||
      getEntityName(classData?.academicYearId) ||
      getEntityName(classData?.gradeLevelId) ||
      getEntityName(classData?.gradeLevel) ||
      "";

    const roomNumber = classData?.roomNumber || classData?.name || "";

    const gender =
      classData?.gender === "male"
        ? "بنين"
        : classData?.gender === "female"
          ? "بنات"
          : "";

    const className =
      [academicYear, roomNumber, gender].filter(Boolean).join(" - ") ||
      item?.className ||
      "—";

    const rawDay = normalizeDay(item?.dayOfWeek || item?.day);
    const rawSlot = Number(item?.slot) || 0;

    return {
      id: getId(item),
      classId: getId(item?.classId || item?.class),
      teacherId: getId(item?.teacherId || item?.teacher),
      subjectId:
        getId(subjectData) ||
        getId(offeringData?.subjectId || offeringData?.subject),
      subjectOfferingId: getId(
        item?.subjectOfferingId || item?.subjectOffering
      ),
      termId: getId(item?.termId || item?.term),
      className,
      teacherName:
        teacherData?.name ||
        teacherData?.username ||
        teacherData?.email ||
        item?.teacherName ||
        "بدون معلم",
      subject: subjectCode ? `${subjectName} - ${subjectCode}` : subjectName,
      subjectName,
      dayOfWeek: rawDay,
      day: getArabicDays(rawDay) || rawDay || "—",
      slotNumber: rawSlot,
      slot: getLectureOrder(rawSlot) || rawSlot || "—",
    };
  });

export const getSubjectTone = (key) => {
  const value = String(key || "subject");

  const hash = Array.from(value).reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  );

  return SUBJECT_TONES[hash % SUBJECT_TONES.length];
};

export const pickDefaultTerm = (options = [], savedTermId = "") =>
  options.find((item) => item.value === savedTermId) ||
  options.find((item) => item.status === "active") ||
  options.find((item) => item.status === "upcoming") ||
  options[0] ||
  null;

export const computeLectureStats = (items = []) => ({
  total: items.length,
  teachers: new Set(items.map((item) => item.teacherId).filter(Boolean)).size,
  subjects: new Set(items.map((item) => item.subjectId).filter(Boolean)).size,
});

export const buildScheduleMap = (items = []) => {
  const map = new Map();

  items.forEach((lecture) => {
    const key = `${normalizeDay(lecture.dayOfWeek)}:${Number(
      lecture.slotNumber
    )}`;

    if (!map.has(key)) {
      map.set(key, []);
    }

    map.get(key).push(lecture);
  });

  return map;
};

export const buildLecturesCsvRows = (items = []) =>
  items.map((item) => ({
    الفصل: item.className,
    المعلم: item.teacherName,
    المادة: item.subject,
    اليوم: item.day,
    الحصة: item.slot,
  }));
