import { academicRecordPeriod } from "../../utils/academicRecordYear.js";

export const DATE_LOCALE = "ar-EG-u-nu-latn";

export const DAY_ALIASES = {
  0: ["sunday", "sun", "الأحد", "الاحد"],
  1: ["monday", "mon", "الإثنين", "الاثنين", "الإثنين"],
  2: ["tuesday", "tue", "الثلاثاء"],
  3: ["wednesday", "wed", "الأربعاء", "الاربعاء"],
  4: ["thursday", "thu", "الخميس"],
  5: ["friday", "fri", "الجمعة"],
  6: ["saturday", "sat", "السبت"],
};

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

export const EXAM_TYPE_LABELS = {
  final: "اختبار نهائي",
  assignment: "واجب",
  activity: "نشاط",
  quiz: "اختبار قصير",
};

export const normalizeId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }
  return String(value || "").trim();
};

export const normalizeText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[ًٌٍَُِّْـ]/g, "");

export const extractCollection = (response, keys = []) => {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) {
    return payload;
  }

  const candidates = [
    payload?.docs,
    payload?.items,
    payload?.results,
    payload?.records,
    payload?.data,
    ...keys.map((key) => payload?.[key]),
  ];

  return candidates.find(Array.isArray) || [];
};

export const extractEntity = (response) => {
  if (!response || typeof response === "string" || response?.status === false) {
    return null;
  }

  const payload = response?.data ?? response;

  return (
    payload?.data?.teacher ||
    payload?.teacher ||
    payload?.data ||
    payload
  );
};

export const getDisplayName = (...sources) => {
  const candidates = [];

  sources.filter(Boolean).forEach((source) => {
    candidates.push(
      source,
      source?.user,
      source?.teacher,
      source?.profile,
      source?.account
    );
  });

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    const combinedName = [candidate?.firstName, candidate?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();

    const name = String(
      candidate?.name ||
        candidate?.fullName ||
        candidate?.teacherName ||
        candidate?.username ||
        combinedName ||
        ""
    ).trim();

    if (name && name !== "المعلم") {
      return name;
    }
  }

  return "";
};

// Prefer the active academic year's class/grade-level references, not the
// unfiltered teacher endpoints, which may return assignments from prior years.
export const getRecordYearId = (record) => {
  if (!record || typeof record !== "object") return "";
  const classItem = record?.class || record?.classId || record?.classroom || record?.classroomId;
  const offering = record?.subjectOffering || record?.subjectOfferingId;
  const gradeLevel = record?.gradeLevel || record?.gradeLevelId;
  const candidates = [
    record?.academicYearId,
    record?.academicYear,
    classItem?.academicYearId,
    classItem?.academicYear,
    classItem?.gradeLevelId?.academicYearId,
    classItem?.gradeLevel?.academicYearId,
    gradeLevel?.academicYearId,
    gradeLevel?.academicYear,
    offering?.academicYearId,
    offering?.academicYear,
    offering?.gradeLevelId?.academicYearId,
    offering?.gradeLevel?.academicYearId,
  ];
  return candidates.map(normalizeId).find(Boolean) || "";
};

export const getLectureId = (lecture) => normalizeId(lecture);
export const getPreparationId = (preparation) => normalizeId(preparation);
export const getPreparationLectureId = (preparation) =>
  normalizeId(preparation?.lecture || preparation?.lectureId);
export const getExamId = (exam) => normalizeId(exam);
export const getProjectId = (project) => normalizeId(project);

export const getEntityName = (value) => {
  if (!value || typeof value !== "object") {
    return "";
  }
  return value.subjectName || value.fullName || value.name || value.title || "";
};

export const getSubjectData = (lecture) => {
  const offering = lecture?.subjectOffering || lecture?.subjectOfferingId || null;
  const subject =
    lecture?.subject ||
    lecture?.subjectId ||
    offering?.subject ||
    offering?.subjectId ||
    null;

  const name =
    getEntityName(subject) ||
    lecture?.subjectName ||
    offering?.subjectName ||
    "مادة غير محددة";

  const code =
    subject?.subjectCode ||
    subject?.code ||
    lecture?.subjectCode ||
    offering?.subjectCode ||
    "";

  return {
    name,
    code,
    label: code ? `${name} - ${code}` : name,
  };
};

export const getClassData = (lecture) => {
  const classItem = lecture?.class || lecture?.classId || null;

  if (!classItem || typeof classItem !== "object") {
    return {
      name: "فصل غير محدد",
      details: "",
    };
  }

  const grade =
    classItem?.gradeLevelId?.name ||
    classItem?.gradeLevel?.name ||
    classItem?.gradeName ||
    "";

  const room = classItem?.roomNumber || classItem?.className || classItem?.name || "";

  const year =
    classItem?.academicYearId?.name ||
    classItem?.academicYear?.name ||
    classItem?.academicYear ||
    "";

  const values = [grade, room]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index);

  return {
    name: values.join(" - ") || "فصل غير محدد",
    details: year,
  };
};

export const getClassId = (value) =>
  normalizeId(value?.class || value?.classId || value);

export const getClassStudentCount = (classItem) => {
  const fetchedCount = Number(classItem?.__studentCount);
  if (Number.isFinite(fetchedCount)) {
    return fetchedCount;
  }

  const arrayCandidates = [
    classItem?.students,
    classItem?.studentIds,
    classItem?.enrolledStudents,
    classItem?.members,
  ];

  const populated = arrayCandidates.find(Array.isArray);
  if (populated) {
    return populated.length;
  }

  const numberCandidates = [
    classItem?.studentsCount,
    classItem?.studentCount,
    classItem?.totalStudents,
    classItem?.enrolledStudentsCount,
  ];

  const numeric = numberCandidates.map(Number).find(Number.isFinite);
  return numeric || 0;
};

export const getClassRowData = (classItem) => {
  const classData = getClassData({ class: classItem });
  return {
    id: getClassId(classItem),
    label: classData.details ? `${classData.name} • ${classData.details}` : classData.name,
    students: getClassStudentCount(classItem),
  };
};

export const formatLocalDate = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

export const getSlotNumber = (lecture) => {
  const value = Number(lecture?.slot || lecture?.period || lecture?.slotNumber);
  return Number.isFinite(value) ? value : 0;
};

export const getSlotLabel = (lecture) => {
  const slot = getSlotNumber(lecture);
  return SLOT_LABELS[slot] || (slot ? `الحصة ${slot}` : "حصة غير محددة");
};

export const isLectureOnDay = (lecture, date) => {
  const aliases = DAY_ALIASES[date.getDay()] || [];
  const lectureDay = normalizeText(lecture?.dayOfWeek || lecture?.day);
  return aliases.some((alias) => normalizeText(alias) === lectureDay);
};

export const getTimestamp = (value) => {
  const dateValue =
    value?.submittedAt ||
    value?.completedAt ||
    value?.gradedAt ||
    value?.updatedAt ||
    value?.createdAt ||
    value?.dueDate ||
    value?.endDate ||
    value?.startDate ||
    value?.date ||
    "";

  const timestamp = new Date(dateValue).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
};

export const formatDateTime = (value) => {
  const timestamp = getTimestamp(value);
  if (!timestamp) {
    return "بدون تاريخ";
  }

  try {
    return new Intl.DateTimeFormat(DATE_LOCALE, {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "بدون تاريخ";
  }
};

export const getEvaluationTitle = (item, fallback) =>
  String(
    item?.title ||
      item?.name ||
      item?.projectTitle ||
      EXAM_TYPE_LABELS[item?.examType] ||
      fallback ||
      ""
  ).trim();

export const getStudentName = (value) => {
  const student = value?.studentId || value?.student || value;
  if (!student || typeof student !== "object") {
    return "طالب غير محدد";
  }

  const combinedName = [student?.firstName, student?.familyName || student?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return student?.name || student?.fullName || combinedName || student?.email || "طالب غير محدد";
};

export const getStudentId = (value) =>
  normalizeId(value?.studentId || value?.student || value);

export const getEvaluationSubjectLabel = (item) => {
  const offering = item?.subjectOfferingId || item?.subjectOffering || null;
  const subject =
    (offering && typeof offering === "object"
      ? offering?.subjectId || offering?.subject
      : null) ||
    item?.subjectId ||
    item?.subject ||
    null;

  if (!subject || typeof subject !== "object") {
    return item?.subjectName || item?.subjectCode || "مادة غير محددة";
  }

  const name = subject?.subjectName || subject?.name || "";
  const code = subject?.subjectCode || subject?.code || "";
  return [name, code].filter(Boolean).join(" - ") || "مادة غير محددة";
};

export const hasProjectGrade = (submission) =>
  submission?.grade !== undefined &&
  submission?.grade !== null &&
  String(submission.grade).trim() !== "";

export const isPendingProjectSubmission = (submission) =>
  Boolean(submission) && !hasProjectGrade(submission);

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
  return candidates.map(normalizeId).find(Boolean) || "";
};

export const filterCurrentYearLectures = (allLectures, classList, yearId) => {
  const currentClasses = classList.filter((item) => {
    const recordYear = getRecordYearId(item);
    return !recordYear || recordYear === yearId;
  });
  const currentClassIds = new Set(currentClasses.map(getClassId).filter(Boolean));
  const lectureList = allLectures.filter((lecture) => {
    const recordYear = getRecordYearId(lecture);
    if (recordYear) return recordYear === yearId;
    const classId = getClassId(lecture);
    // If the API did not populate the year, a known class assignment
    // is still enough to reject lectures belonging to old classes.
    return !classId || !classList.length || currentClassIds.has(classId);
  });
  return { currentClasses, lectureList };
};

export const isActivityLecture = (lecture) => {
  const offering = lecture?.subjectOfferingId || lecture?.subjectOffering;
  const subject =
    lecture?.subjectId || lecture?.subject || offering?.subjectId || offering?.subject;
  return Boolean(subject && typeof subject === "object" && subject.isActivity === true);
};

export const filterCurrentYearEvaluations = (items, activeYearId) =>
  items.filter(
    (item) =>
      academicRecordPeriod(
        item,
        activeYearId,
        Array.isArray(item?.classes)
          ? item.classes
          : Array.isArray(item?.classIds)
            ? item.classIds
            : Array.isArray(item?.classrooms)
              ? item.classrooms
              : []
      ) !== "historical"
  );

export const getGreetingForHour = (hour) => {
  if (hour < 12) return "صباح الخير";
  if (hour < 18) return "مساء الخير";
  return "مساء النور";
};

export const buildAttendancePath = (lecture, date = new Date()) => {
  const classId = getClassId(lecture);
  const lectureId = getLectureId(lecture);
  const params = new URLSearchParams();
  if (classId) params.set("classId", classId);
  if (lectureId) params.set("lectureId", lectureId);
  params.set("date", formatLocalDate(date));
  return `/teacher/attendance?${params.toString()}`;
};
