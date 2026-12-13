export const DRAFT_CACHE_TTL_MS = 2 * 60 * 60 * 1000;

/*
 * أي أسبوع يُحفظ فيه التحضير.
 *
 * لم تكن هذه الشاشة تعرف شيئًا عن الأسابيع: كانت ترسل `lecture` وحده، فيُسند
 * الخادم التحضير إلى الأسبوع الجاري دائمًا. والمعلمات يُحضّرن يوم الخميس أو
 * الجمعة للأسبوع التالي، فكان عملهن يُقيَّد على الأسبوع الحالي، ويبقى الأسبوع
 * الذي حضّرن له فارغًا في الجدول.
 *
 * الأسبوع الدراسي يبدأ السبت، وهو التاريخ الذي يُسمّى به الأسبوع في الخادم.
 */
export const SATURDAY = 6;

export const toDateOnly = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** سبت الأسبوع الذي يقع فيه هذا التاريخ. */
export const startOfWeek = (value) => {
  const parsed =
    value instanceof Date ? value : new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(parsed.getTime())) return "";

  const anchor = new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
    ),
  );

  anchor.setUTCDate(
    anchor.getUTCDate() - ((anchor.getUTCDay() - SATURDAY + 7) % 7),
  );

  return toDateOnly(anchor);
};

/*
 * اليوم بتوقيت المدرسة لا بتوقيت المتصفح.
 *
 * الفارق يهمّ هنا تحديدًا: بين منتصف الليل والثالثة فجرًا في الرياض يكون
 * المتصفح خارج المملكة على يوم آخر، وإن صادف ذلك ليلة السبت اختلف الأسبوع
 * كله. الخادم يحسبها بتوقيت الرياض، وهذه الشاشة تفعل المثل.
 */
export const SCHOOL_TIME_ZONE = "Asia/Riyadh";

export const todayAtSchool = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export const addWeeks = (weekOf, count) => {
  const anchor = new Date(`${weekOf}T00:00:00.000Z`);
  anchor.setUTCDate(anchor.getUTCDate() + count * 7);
  return toDateOnly(anchor);
};

export const ARABIC_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

/** «٢٦ سبتمبر – ٢ أكتوبر» — الأسبوع كما تقرؤه المعلمة، لا تاريخ مفرد. */
export const formatWeekRange = (weekOf) => {
  if (!weekOf) return "";

  const start = new Date(`${weekOf}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) return "";

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);

  const startLabel = `${start.getUTCDate()} ${ARABIC_MONTHS[start.getUTCMonth()]}`;
  const endLabel = `${end.getUTCDate()} ${ARABIC_MONTHS[end.getUTCMonth()]}`;

  return `${startLabel} – ${endLabel}`;
};

export const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

export const EMPTY_LECTURE_CONTEXT = {
  subjectId: "",
  subjectName: "المادة",
  subjectOfferingId: "",
  gradeLevelId: "",
  gradeName: "الصف الدراسي",
};

export const EMPTY_FORM = {
  lecture: "",
  unitId: "",
  lessonId: "",
  lessonTitle: "",
  warmup: "",
  vocabulary: "",
  objectives: [""],
  digitalContentIds: [],
  teachingStrategies: [],
  otherTeachingStrategy: "",
  educationalAids: [],
  otherEducationalAid: "",
  thinkingSkills: "",
  lessonClosing: "",
  enrichments: [],
  homeworks: [],
  exams: [],
  activities: [],
  teacherInstructions: "",
};

export const STATUS_META = {
  draft: { label: "مسودة", tone: "warning" },
  pending: { label: "بانتظار المراجعة", tone: "info" },
  approved: { label: "معتمد", tone: "success" },
  needs_revision: { label: "يحتاج تعديل", tone: "error" },
};

export const SCHOOL_ADMIN_ROLES = [
  "OWNER",
  "SUPERVISOR",
  "MANAGER",
  "ADMIN",
  "SUPER_ADMIN",
];

export const ASSIGNMENT_GROUPS = [
  { key: "enrichments", label: "إثراءات المعلم", singular: "إثراء" },
  { key: "homeworks", label: "واجبات", singular: "واجب" },
  { key: "exams", label: "اختبارات", singular: "اختبار" },
  { key: "activities", label: "أنشطة", singular: "نشاط" },
];

export const RESOURCE_GROUP_BY_TYPE = {
  enrichment: "enrichments",
  homework: "homeworks",
  quiz: "exams",
  activity: "activities",
};

export const RESOURCE_TYPE_BY_GROUP = {
  enrichments: "enrichment",
  homeworks: "homework",
  exams: "quiz",
  activities: "activity",
};

export const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }
  return String(value || "").trim();
};

export const normalizeRole = (value) =>
  String(value || "").trim().toUpperCase();

export const getDraftCacheKey = (lectureId) => {
  const id = normalizeId(lectureId);
  return id ? `nasaq:structured-preparation:${id}` : "";
};

export const readDraftCache = (lectureId) => {
  if (typeof window === "undefined") return null;
  const key = getDraftCacheKey(lectureId);
  if (!key) return null;

  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(key) || "null");
    if (!parsed?.form || !parsed?.updatedAt) return null;
    if (Date.now() - Number(parsed.updatedAt) > DRAFT_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const writeDraftCache = (lectureId, form) => {
  if (typeof window === "undefined") return;
  const key = getDraftCacheKey(lectureId);
  if (!key) return;

  try {
    window.sessionStorage.setItem(
      key,
      JSON.stringify({
        updatedAt: Date.now(),
        form: { ...form, lecture: normalizeId(lectureId) },
      })
    );
  } catch {
    // sessionStorage may be unavailable in hardened/private browser modes.
  }
};

export const clearDraftCache = (lectureId) => {
  if (typeof window === "undefined") return;
  const key = getDraftCacheKey(lectureId);
  if (!key) return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage cleanup failures.
  }
};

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

export const extractList = (value, preferredKeys = []) => {
  const payload = unwrap(value);
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const keys = [
    ...preferredKeys,
    "docs",
    "items",
    "results",
    "records",
    "data",
  ];

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }

  return Object.values(payload).find(Array.isArray) || [];
};

export const extractEntity = (value) => {
  const payload = unwrap(value);
  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return {};
  }
  return payload.preparation || payload.lecture || payload.item || payload;
};

export const getName = (value, fallback = "") => {
  if (value && typeof value === "object") {
    return String(
      value.name ||
        value.title ||
        value.label ||
        value.subjectName ||
        value.lessonTitle ||
        fallback
    ).trim();
  }
  return String(value || fallback).trim();
};

export const getAttachmentLabel = (file, index = 0) => {
  if (typeof file === "string") {
    const name = file.split("/").filter(Boolean).pop() || "";
    try {
      return decodeURIComponent(name) || `مرفق ${index + 1}`;
    } catch {
      return name || `مرفق ${index + 1}`;
    }
  }

  return String(
    file?.originalName ||
      file?.name ||
      file?.filename ||
      file?.storedName ||
      file?.path?.split?.("/")?.pop?.() ||
      `مرفق ${index + 1}`
  );
};

export const getCurrentUser = (authUser) => {
  const auth = typeof authUser === "function" ? authUser() : authUser;
  return auth?.user || auth || {};
};

export const getLectureOffering = (lecture) =>
  (lecture?.subjectOfferingId && typeof lecture.subjectOfferingId === "object"
    ? lecture.subjectOfferingId
    : null) ||
  (lecture?.subjectOffering && typeof lecture.subjectOffering === "object"
    ? lecture.subjectOffering
    : null) ||
  {};

export const getLectureSubject = (lecture) => {
  const offering = getLectureOffering(lecture);

  const subjectCandidates = [
    lecture?.subjectId,
    lecture?.subject,
    offering?.subjectId,
    offering?.subject,
  ];
  const entity =
    subjectCandidates.find(
      (item) => item && typeof item === "object" && !Array.isArray(item)
    ) || {};
  const id = subjectCandidates.map(normalizeId).find(Boolean) || "";

  return {
    id,
    name:
      getName(entity) ||
      String(
        lecture?.subjectName ||
          offering?.subjectName ||
          offering?.subject?.name ||
          offering?.subjectId?.name ||
          ""
      ).trim() ||
      "المادة",
    offeringId: normalizeId(
      lecture?.subjectOfferingId || lecture?.subjectOffering
    ),
  };
};

export const getLectureClassId = (lecture) =>
  normalizeId(lecture?.classId || lecture?.class);

export const getLectureLabel = (lecture) => {
  const subject = getLectureSubject(lecture);
  const classroom =
    (lecture?.classId && typeof lecture.classId === "object"
      ? lecture.classId
      : null) ||
    (lecture?.class && typeof lecture.class === "object" ? lecture.class : null) ||
    {};
  const className =
    getName(classroom) || classroom?.roomNumber || lecture?.className || "";
  const slot = lecture?.slot || lecture?.period || "";
  const day = lecture?.dayOfWeek || lecture?.day || "";

  return [subject.name, className, day, slot ? `الحصة ${slot}` : ""]
    .filter(Boolean)
    .join(" — ");
};

export const normalizeObjectiveRows = (value) => {
  const source = Array.isArray(value) ? value : [];
  const rows = source
    .map((item) =>
      typeof item === "string"
        ? item
        : item?.text || item?.title || item?.name || ""
    )
    .map((item) => String(item || ""));
  return rows.length ? rows : [""];
};

export const normalizeIds = (value) =>
  (Array.isArray(value) ? value : [])
    .map((item) => normalizeId(item?.libraryItemId || item?.itemId || item))
    .filter(Boolean);

export const normalizeChoiceArray = (value) =>
  (Array.isArray(value) ? value : [])
    .map((item) =>
      typeof item === "string"
        ? item
        : item?.value || item?.id || item?.name || item?.label || ""
    )
    .map((item) => String(item || "").trim())
    .filter(Boolean);

export const normalizeAssignmentItems = (value) =>
  (Array.isArray(value) ? value : []).map((item, index) => {
    if (typeof item === "string") {
      return { id: item, resourceId: item, title: item };
    }
    return {
      ...item,
      id: normalizeId(item) || String(item?.key || `local-${index}`),
      resourceId: normalizeId(item?._id || item?.resourceId) || "",
      examId: normalizeId(item?.examId) || "",
      projectId: normalizeId(item?.projectId) || "",
      title:
        getName(item) ||
        item?.examTitle ||
        item?.lessonTitle ||
        `عنصر ${index + 1}`,
      startDate: String(
        item?.startAt || item?.startDate || item?.from || ""
      ).slice(0, 10),
      endDate: String(item?.dueAt || item?.endDate || item?.to || "").slice(
        0,
        10
      ),
      description: String(item?.description || ""),
      link: String(item?.link || ""),
      totalGrade: item?.totalGrade ?? "",
    };
  });

export const groupResources = (resources = []) => {
  const grouped = {
    enrichments: [],
    homeworks: [],
    exams: [],
    activities: [],
  };

  (Array.isArray(resources) ? resources : []).forEach((resource) => {
    const group =
      RESOURCE_GROUP_BY_TYPE[
        String(resource?.type || "")
          .trim()
          .toLowerCase()
      ];

    if (!group) return;

    grouped[group].push(normalizeAssignmentItems([resource])[0]);
  });

  return grouped;
};

export const getStatus = (preparation) => {
  const status = String(
    preparation?.status || preparation?.reviewStatus || "draft"
  )
    .trim()
    .toLowerCase();

  if (status === "pending_review" || status === "submitted") return "pending";
  return STATUS_META[status] ? status : "draft";
};

export const makePayload = (form) => {
  const teachingAids = [...form.educationalAids];

  if (
    form.educationalAids.some(
      (value) =>
        String(value).trim().toLowerCase() === "other" ||
        String(value).trim() === "أخرى"
    ) &&
    String(form.otherEducationalAid || "").trim()
  ) {
    teachingAids.push(String(form.otherEducationalAid).trim());
  }

  const payload = {
    warmUp: String(form.warmup || ""),
    vocabulary: String(form.vocabulary || ""),
    objectives: form.objectives
      .map((item) => String(item || "").trim())
      .filter(Boolean),
    digitalContentIds: form.digitalContentIds.map(normalizeId).filter(Boolean),
    teachingStrategies: form.teachingStrategies,
    strategiesOther: String(form.otherTeachingStrategy || ""),
    teachingAids,
    thinkingSkills: String(form.thinkingSkills || ""),
    closure: String(form.lessonClosing || ""),
    teacherInstructions: String(form.teacherInstructions || ""),
  };

  const lessonId = normalizeId(form.lessonId);

  if (lessonId) {
    payload.lessonId = lessonId;
  }

  return payload;
};

export const makeChangedPayload = (form, previousSnapshot = "") => {
  const current = makePayload(form);

  let previous = {};
  try {
    const parsed = JSON.parse(previousSnapshot || "{}");
    previous = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    previous = {};
  }

  const changed = {};

  Object.entries(current).forEach(([key, value]) => {
    const before = previous?.[key];
    if (JSON.stringify(value) !== JSON.stringify(before)) {
      changed[key] = value;
    }
  });

  return changed;
};

export const snapshot = (form) =>
  JSON.stringify({
    lecture: normalizeId(form.lecture),
    ...makePayload(form),
  });

export const assignmentCount = (form) =>
  ASSIGNMENT_GROUPS.reduce(
    (total, group) => total + (form[group.key]?.length || 0),
    0
  );

export const isStructuredPreparationComplete = (form) =>
  Boolean(normalizeId(form?.lessonId)) &&
  Array.isArray(form?.objectives) &&
  form.objectives.some((item) => String(item || "").trim()) &&
  Array.isArray(form?.digitalContentIds) &&
  form.digitalContentIds.length > 0 &&
  assignmentCount(form) > 0;

export const isOtherChoice = (item) => {
  const value = String(
    item?.value || item?.id || item?.name || item?.label || ""
  )
    .trim()
    .toLowerCase();
  return value === "other" || value === "أخرى" || value.includes("other");
};

export const normalizeReferenceChoices = (value) =>
  (Array.isArray(value) ? value : []).map((item, index) => {
    if (typeof item === "string") {
      return { id: item, value: item, label: item };
    }
    const id = String(item?.value || item?.id || item?._id || index);
    return {
      ...item,
      id,
      value: String(item?.value || item?.id || item?._id || item?.name || id),
      label: getName(item, id),
    };
  });

export const getReferenceLists = (response) => {
  const data = extractEntity(response);
  const strategies =
    data?.teachingStrategies ||
    data?.strategies ||
    data?.teaching_strategies ||
    data?.methods ||
    [];
  const aids =
    data?.educationalAids ||
    data?.teachingAids ||
    data?.aids ||
    data?.educational_aids ||
    [];

  return {
    strategies: normalizeReferenceChoices(strategies),
    aids: normalizeReferenceChoices(aids),
  };
};

export const getStructuredForm = (preparation = {}) => {
  const lessonRef = preparation?.lessonId || preparation?.lesson || null;
  const resources = groupResources(preparation?.resources);

  return {
    lecture: normalizeId(preparation?.lecture || preparation?.lectureId),
    unitId: normalizeId(
      preparation?.unitId ||
        preparation?.unit ||
        lessonRef?.unitId ||
        lessonRef?.unit
    ),
    lessonId: normalizeId(lessonRef),
    lessonTitle: String(preparation?.lessonTitle || getName(lessonRef) || ""),
    warmup: String(
      preparation?.warmUp ||
        preparation?.warmup ||
        preparation?.introduction ||
        ""
    ),
    vocabulary: String(
      preparation?.vocabulary || preparation?.lessonVocabulary || ""
    ),
    objectives: normalizeObjectiveRows(preparation?.objectives),
    digitalContentIds: normalizeIds(
      preparation?.digitalContentIds ||
        preparation?.digitalContents ||
        preparation?.libraryItems
    ),
    teachingStrategies: normalizeChoiceArray(preparation?.teachingStrategies),
    otherTeachingStrategy: String(
      preparation?.strategiesOther || preparation?.otherTeachingStrategy || ""
    ),
    educationalAids: normalizeChoiceArray(
      preparation?.teachingAids || preparation?.educationalAids
    ),
    otherEducationalAid: "",
    thinkingSkills: String(preparation?.thinkingSkills || ""),
    lessonClosing: String(
      preparation?.closure ||
        preparation?.lessonClosing ||
        preparation?.closing ||
        ""
    ),
    enrichments: resources.enrichments.length
      ? resources.enrichments
      : normalizeAssignmentItems(preparation?.enrichments),
    homeworks: resources.homeworks.length
      ? resources.homeworks
      : normalizeAssignmentItems(
          preparation?.homeworks || preparation?.assignments
        ),
    exams: resources.exams.length
      ? resources.exams
      : normalizeAssignmentItems(preparation?.exams),
    activities: resources.activities.length
      ? resources.activities
      : normalizeAssignmentItems(preparation?.activities),
    teacherInstructions: String(preparation?.teacherInstructions || ""),
  };
};

export const dateOnlyToIso = (value, endOfDay = false) => {
  const date = String(value || "").trim();

  if (!date) return "";

  const suffix = endOfDay ? "T23:59:59.999Z" : "T00:00:00.000Z";

  return `${date}${suffix}`;
};

export const validatePreparationForm = (form) => {
  const errors = [];
  if (!normalizeId(form.lessonId)) {
    errors.push({
      message: "اختر درسًا من المنهج",
      target: "lesson-section",
      step: 1,
    });
  }
  if (!form.objectives.some((item) => String(item || "").trim())) {
    errors.push({
      message: "أضف هدفاً واحداً على الأقل",
      target: "objectives-section",
      step: 1,
    });
  }
  if (!form.digitalContentIds.length) {
    errors.push({
      message: "اختر المحتوى الرقمي المرتبط بالدرس",
      target: "digital-content-section",
      step: 1,
    });
  }
  if (!assignmentCount(form)) {
    errors.push({
      message: "أضف إثراء أو واجب أو اختبار أو نشاط",
      target: "assignments-section",
      step: 2,
    });
  }
  return errors;
};

export const matchesPreparationContext = (
  item,
  { subjectOfferingId = "", lecture = null } = {}
) => {
  const offeringId = normalizeId(
    item?.subjectOfferingId ||
      item?.subjectOffering ||
      item?.offeringId ||
      item?.offering
  );
  const classId = getLectureClassId(lecture || {});
  const itemClassIds = (
    Array.isArray(item?.classIds)
      ? item.classIds
      : item?.classId
        ? [item.classId]
        : item?.class
          ? [item.class]
          : []
  )
    .map(normalizeId)
    .filter(Boolean);

  const offeringMatches = !subjectOfferingId
    ? true
    : offeringId === subjectOfferingId;
  const classMatches = !classId ? true : itemClassIds.includes(classId);

  return offeringMatches && classMatches;
};
