import { isPreparationComplete } from "../../shared/preparation/completion.js";

export const DATE_LOCALE = "ar-EG-u-nu-latn";

export const DAYS = [
  {
    key: "sunday",
    label: "الأحد",
    shortLabel: "أحد",
    jsDay: 0,
    aliases: ["sunday", "sun", "الأحد", "الاحد"],
  },
  {
    key: "monday",
    label: "الاثنين",
    shortLabel: "اثنين",
    jsDay: 1,
    aliases: ["monday", "mon", "الإثنين", "الاثنين"],
  },
  {
    key: "tuesday",
    label: "الثلاثاء",
    shortLabel: "ثلاثاء",
    jsDay: 2,
    aliases: ["tuesday", "tue", "الثلاثاء"],
  },
  {
    key: "wednesday",
    label: "الأربعاء",
    shortLabel: "أربعاء",
    jsDay: 3,
    aliases: ["wednesday", "wed", "الأربعاء", "الاربعاء"],
  },
  {
    key: "thursday",
    label: "الخميس",
    shortLabel: "خميس",
    jsDay: 4,
    aliases: ["thursday", "thu", "الخميس"],
  },
  {
    key: "friday",
    label: "الجمعة",
    shortLabel: "جمعة",
    jsDay: 5,
    aliases: ["friday", "fri", "الجمعة"],
  },
  {
    key: "saturday",
    label: "السبت",
    shortLabel: "سبت",
    jsDay: 6,
    aliases: ["saturday", "sat", "السبت"],
  },
];

export const SLOT_LABELS = {
  1: "الحصة الأولى",
  2: "الحصة الثانية",
  3: "الحصة الثالثة",
  4: "الحصة الرابعة",
  5: "الحصة الخامسة",
  6: "الحصة السادسة",
  7: "الحصة السابعة",
  8: "الحصة الثامنة",
  9: "الحصة التاسعة",
  10: "الحصة العاشرة",
};

/**
 * حالة التحضير في بوابة المعلم تعتمد على اكتمال خطوات التحضير نفسها،
 * وليست على قرار المراجعة. المطلوب اكتماله هو نفس شروط النموذج:
 * درس + هدف واحد على الأقل + محتوى رقمي + تكليف واحد على الأقل.
 */
export const PREPARATION_STATE = {
  none: {
    key: "none",
    label: "تحتاج تحضير",
    dot: "#cf9221",
    text: "#97630f",
    tint: "rgba(207, 146, 33, .035)",
  },
  draft: {
    key: "draft",
    label: "مسودة",
    dot: "#6b7f95",
    text: "#4d637a",
    tint: "rgba(107, 127, 149, .05)",
  },
  sent: {
    key: "sent",
    label: "تم التحضير",
    dot: "#25906a",
    text: "#197857",
    tint: "rgba(38, 144, 106, .035)",
  },
  activity: {
    key: "activity",
    label: "نشاط — لا يحتاج تحضير",
    dot: "#8d98a6",
    text: "#6b7785",
    tint: "rgba(141, 152, 166, .04)",
  },
};

export const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }
  return String(value || "").trim();
};

export const isMongoId = (value) => /^[a-f\d]{24}$/i.test(normalizeId(value));

export const normalizeText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, "");

export const unwrapResponse = (response) => {
  let payload = response;
  for (let index = 0; index < 5; index += 1) {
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
  return payload;
};

export const extractCollection = (response, extraKeys = []) => {
  const payload = unwrapResponse(response);
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const candidates = [
    payload.docs,
    payload.items,
    payload.results,
    payload.records,
    payload.lectures,
    payload.preparations,
    payload.data,
    ...extraKeys.map((key) => payload?.[key]),
  ];

  return candidates.find(Array.isArray) || [];
};

export const extractDutySupervisorAssignment = (response, date) => {
  const payload = unwrapResponse(response);
  if (!payload) return null;

  const collections = Array.isArray(payload)
    ? payload
    : [
        payload?.docs,
        payload?.items,
        payload?.results,
        payload?.records,
        payload?.assignments,
        payload?.dutySupervisors,
        payload?.data,
      ].find(Array.isArray);

  if (Array.isArray(collections)) {
    return (
      collections.find((item) => String(item?.date || "").slice(0, 10) === date) ||
      collections[0] ||
      null
    );
  }

  return typeof payload === "object" ? payload : null;
};

export const getDutySupervisorEntries = (assignment) => {
  if (!assignment || typeof assignment !== "object") return [];

  const source =
    [
      assignment?.supervisors,
      assignment?.teachers,
      assignment?.teacherIds,
      assignment?.supervisorIds,
    ].find(Array.isArray) || [];

  const parallelNames =
    [
      assignment?.teacherNames,
      assignment?.supervisorNames,
      assignment?.names,
    ].find(Array.isArray) || [];

  return source
    .map((entry, index) => {
      const objectEntry =
        entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};

      const teacher =
        objectEntry?.teacher && typeof objectEntry.teacher === "object"
          ? objectEntry.teacher
          : objectEntry?.teacherId && typeof objectEntry.teacherId === "object"
            ? objectEntry.teacherId
            : objectEntry?.user && typeof objectEntry.user === "object"
              ? objectEntry.user
              : {};

      const ids = [
        entry,
        objectEntry?.teacherId,
        objectEntry?.teacher,
        objectEntry?.userId,
        objectEntry?.user,
        objectEntry?._id,
        objectEntry?.id,
        teacher?._id,
        teacher?.id,
      ]
        .map(normalizeId)
        .filter(Boolean);

      const parallelName = parallelNames[index];
      const name = String(
        objectEntry?.teacherName ||
          objectEntry?.supervisorName ||
          objectEntry?.name ||
          teacher?.name ||
          teacher?.fullName ||
          (typeof parallelName === "string"
            ? parallelName
            : parallelName?.name || parallelName?.teacherName || "") ||
          ""
      ).trim();

      return {
        ids: Array.from(new Set(ids)),
        name,
      };
    })
    .filter((entry) => entry.ids.length > 0 || entry.name);
};

export const isFailedResponse = (response) =>
  typeof response === "string" ||
  response?.status === false ||
  Number(response?.statusCode) >= 400;

export const getErrorMessage = (response, fallback) => {
  const message =
    typeof response === "string"
      ? response
      : response?.message || response?.data?.message || response?.error || fallback;

  if (/network error|err_failed|cors/i.test(String(message || ""))) {
    return "تعذر الاتصال بالخادم. راجع إعدادات CORS في الباك ثم أعد المحاولة.";
  }

  return message;
};

export const resolveTeacherId = (authRoot, currentUser) => {
  const candidates = [
    authRoot?.teacherId,
    authRoot?.teacher,
    authRoot?.profile,
    authRoot?.user?.teacherId,
    authRoot?.user?.teacher,
    currentUser?.teacherId,
    currentUser?.teacher,
    currentUser?.profile,
    currentUser?._id,
    currentUser?.id,
  ];
  return candidates.map(normalizeId).find(isMongoId) || "";
};

export const getLectureId = (lecture) => normalizeId(lecture);

export const getClassEntity = (lecture) => {
  const value =
    lecture?.class ||
    lecture?.classId ||
    lecture?.classroom ||
    lecture?.schoolClass ||
    null;
  return value && typeof value === "object" ? value : null;
};

export const getClassId = (lecture) =>
  normalizeId(
    lecture?.class || lecture?.classId || lecture?.classroom || lecture?.schoolClass
  );

export const getClassLabel = (lecture) => {
  const classEntity = getClassEntity(lecture);
  if (!classEntity) return "فصل غير محدد";

  const gradeName = String(
    classEntity?.gradeLevelId?.name ||
      classEntity?.gradeLevel?.name ||
      classEntity?.gradeName ||
      ""
  ).trim();

  const roomNumber = String(classEntity?.roomNumber || "").trim();
  const explicitName = String(
    classEntity?.className || classEntity?.title || classEntity?.displayName || ""
  ).trim();

  const roomLabel = roomNumber ? `فصل ${roomNumber}` : explicitName;
  return [gradeName, roomLabel].filter(Boolean).join(" - ") || "فصل غير محدد";
};

export const getSubjectEntity = (lecture) => {
  const offering = lecture?.subjectOffering || lecture?.subjectOfferingId || null;
  return (
    lecture?.subject ||
    lecture?.subjectId ||
    offering?.subject ||
    offering?.subjectId ||
    null
  );
};

/** «نشاط غير دراسي» — breakfast, play: on the timetable, never prepared. */
export const isActivityLecture = (lecture) => {
  const subject = getSubjectEntity(lecture);
  return Boolean(subject && typeof subject === "object" && subject.isActivity === true);
};

export const getSubjectData = (lecture) => {
  const subject = getSubjectEntity(lecture);
  const offering = lecture?.subjectOffering || lecture?.subjectOfferingId || null;

  const name = String(
    subject?.name ||
      subject?.title ||
      subject?.subjectName ||
      lecture?.subjectName ||
      offering?.subjectName ||
      "مادة غير محددة"
  ).trim();

  const code = String(
    subject?.subjectCode ||
      subject?.code ||
      lecture?.subjectCode ||
      offering?.subjectCode ||
      ""
  ).trim();

  return {
    id: normalizeId(subject) || normalizeId(offering),
    name,
    code,
    label: code ? `${name} - ${code}` : name,
  };
};

export const getSlotNumber = (lecture) => {
  const value = Number(lecture?.slot || lecture?.period || lecture?.slotNumber);
  return Number.isFinite(value) ? value : 0;
};

export const getSlotLabel = (lecture) => {
  const slot = getSlotNumber(lecture);
  return SLOT_LABELS[slot] || (slot ? `الحصة ${slot}` : "حصة");
};

export const getLectureDayKey = (lecture) => {
  const value = normalizeText(lecture?.dayOfWeek || lecture?.day);
  return (
    DAYS.find((day) => day.aliases.some((alias) => normalizeText(alias) === value))
      ?.key || ""
  );
};

export const getPreparationLectureId = (preparation) =>
  normalizeId(preparation?.lecture || preparation?.lectureId);

export const getPreparationId = (preparation) => normalizeId(preparation);

export const getPreparationState = (preparation) => {
  if (!getPreparationId(preparation)) return PREPARATION_STATE.none;
  return isPreparationComplete(preparation)
    ? PREPARATION_STATE.sent
    : PREPARATION_STATE.draft;
};

/** The state shown for a lecture: an activity is never "needs preparation". */
export const getLecturePreparationState = (lecture) =>
  isActivityLecture(lecture)
    ? PREPARATION_STATE.activity
    : getPreparationState(lecture?.schedulePreparation);

export const formatLocalDate = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

export const getStartOfWeek = (date = new Date()) => {
  const start = new Date(date);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());
  return start;
};

export const getDateForDay = (weekStart, jsDay) => {
  const date = new Date(weekStart);
  date.setDate(weekStart.getDate() + jsDay);
  return date;
};

export const formatDayDate = (date) =>
  new Intl.DateTimeFormat(DATE_LOCALE, {
    day: "numeric",
    month: "short",
  }).format(date);

export const formatWeekRange = (weekStart) => {
  const weekEnd = getDateForDay(weekStart, 6);
  const formatter = new Intl.DateTimeFormat(DATE_LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `${formatter.format(weekStart)} — ${formatter.format(weekEnd)}`;
};

export const computePreparationCounts = (enrichedLectures) => {
  const counts = { sent: 0, draft: 0, none: 0 };
  enrichedLectures.forEach((lecture) => {
    const key = getLecturePreparationState(lecture).key;
    // Activities are not part of the week to prepare.
    if (key === "activity") return;
    if (key === "sent") counts.sent += 1;
    else if (key === "none") counts.none += 1;
    else counts.draft += 1;
  });
  return counts;
};

export const buildPreparationTargetPath = (lecture, { isPreparationMode, weekStart }) => {
  const lectureId = getLectureId(lecture);
  const preparationId = getPreparationId(lecture?.schedulePreparation);
  const returnTo = isPreparationMode
    ? `/teacher/schedule?mode=prepare&weekOf=${formatLocalDate(weekStart)}`
    : `/teacher/schedule?weekOf=${formatLocalDate(weekStart)}`;

  if (preparationId) {
    const target = isPreparationComplete(lecture.schedulePreparation)
      ? `/teacher/preparations/${preparationId}`
      : `/teacher/preparations/edit/${preparationId}`;
    return `${target}?returnTo=${encodeURIComponent(returnTo)}`;
  }

  if (!lectureId) return null;
  return `/teacher/preparations/add?lectureId=${lectureId}&returnTo=${encodeURIComponent(returnTo)}`;
};
