import { translateGender } from "../../../utils/helpers/translateGender.js";

export const FORM_CARD_SX = {
  mt: 1.25,
  p: { xs: 1.5, md: 2 },
  overflow: "visible",
  border: "1px solid rgba(36,74,112,0.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream)",
  boxShadow: "0 12px 28px rgba(18,47,77,0.06)",

  "& .MuiFormControl-root": {
    width: "100%",
    margin: 0,
  },

  "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
    minHeight: 48,
    backgroundColor: "var(--color-white)",
    borderRadius: "12px",
  },

  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(36,74,112,0.16)",
  },

  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--color-gold)",
    borderWidth: "1px",
  },
};

export const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? response;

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
      payload?.offerings,
      payload?.assignments,
      payload?.teachers,
      payload?.data,
    ].find(Array.isArray) || []
  );
};

export const getId = (value) => {
  if (value && typeof value === "object") {
    return String(value._id || value.id || "").trim();
  }

  return String(value || "").trim();
};

export const normalizeDay = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

export const getAcademicYearId = (item) =>
  getId(item?.academicYearId || item?.academicYear);

export const getGradeLevelId = (item) =>
  getId(item?.gradeLevelId || item?.gradeLevel);

export const getLectureClass = (lecture) =>
  lecture?.classId || lecture?.class || null;

export const getLectureOffering = (lecture) =>
  lecture?.subjectOfferingId || lecture?.subjectOffering || null;

export const getLectureTeacher = (lecture) =>
  lecture?.teacherId || lecture?.teacher || null;

export const getOfferingSubject = (item) =>
  item?.subjectId || item?.subject || item?.subjectDetails || null;

export const getOfferingSubjectId = (item) => getId(getOfferingSubject(item));

export const getOfferingTermId = (item) => getId(item?.termId || item?.term);

export const getAssignmentTeacher = (item) =>
  item?.teacherId || item?.teacher || null;

export const getAssignmentOfferingId = (item) =>
  getId(item?.subjectOfferingId || item?.subjectOffering);

export const mapClass = (item) => {
  const academicYear =
    item?.academicYearId?.name ||
    item?.academicYear?.name ||
    (typeof item?.academicYear === "string" ? item.academicYear : "");

  const className = item?.name || item?.roomNumber || "فصل";
  const gender = translateGender(item?.gender, "class");

  return {
    id: getId(item),
    name:
      [
        academicYear,
        className,
        item?.roomNumber && item.roomNumber !== className
          ? item.roomNumber
          : "",
        gender,
      ]
        .filter(Boolean)
        .join(" - ") || "فصل",
  };
};

export const mapTerm = (item) => ({
  id: getId(item),
  name: item?.name || `الترم ${item?.order || ""}`,
  order: Number(item?.order) || 0,
  status: item?.status || "",
});

export const mapOffering = (item) => {
  const subject = getOfferingSubject(item);

  return {
    id: getId(item),
    subjectId: getOfferingSubjectId(item),
    name:
      subject?.subjectName ||
      subject?.name ||
      item?.subjectName ||
      item?.name ||
      "مادة",
  };
};

export const mapTeacher = (item) => ({
  id: getId(item),
  name:
    item?.fullName ||
    item?.name ||
    item?.username ||
    item?.email ||
    "معلم",
});

export const uniqueById = (items = []) => {
  const result = [];
  const ids = new Set();

  items.forEach((item) => {
    const id = getId(item);

    if (!id || ids.has(id)) {
      return;
    }

    ids.add(id);
    result.push(item);
  });

  return result;
};

export const getLocalTeacherSubjectIds = (teacherId) => {
  if (!teacherId || typeof localStorage === "undefined") {
    return [];
  }

  const schoolId = localStorage.getItem("schoolId") || "school";

  try {
    const value = JSON.parse(
      localStorage.getItem(`nasaq:teacher-subjects:${schoolId}:${teacherId}`) ||
        "[]"
    );

    return Array.isArray(value) ? value.map(getId).filter(Boolean) : [];
  } catch {
    return [];
  }
};

export const getBackendTeacherSubjectIds = (teacher) => {
  const source = Array.isArray(teacher?.subjects)
    ? teacher.subjects
    : Array.isArray(teacher?.subject)
      ? teacher.subject
      : Array.isArray(teacher?.subjectIds)
        ? teacher.subjectIds
        : [];

  return source.map(getId).filter(Boolean);
};

export const pickDefaultTerm = (terms = [], preferredTermId = "") =>
  (preferredTermId
    ? terms.find((item) => item.id === preferredTermId)
    : null) ||
  terms.find((item) => item.status === "active") ||
  terms.find((item) => item.status === "upcoming") ||
  terms[0] ||
  null;

export const extractInitialLectureFields = (lecture) => {
  const lectureClass = getLectureClass(lecture);
  const lectureOffering = getLectureOffering(lecture);
  const lectureTeacher = getLectureTeacher(lecture);

  return {
    lectureClass,
    lectureOffering,
    lectureTeacher,
    classId: getId(lectureClass),
    subjectOfferingId: getId(lectureOffering),
    teacherId: getId(lectureTeacher),
    termId: getId(
      lecture?.termId ||
        lecture?.term ||
        lectureOffering?.termId ||
        lectureOffering?.term
    ),
    dayOfWeek: normalizeDay(lecture?.dayOfWeek || lecture?.day),
    slot: String(Number(lecture?.slot) || ""),
  };
};

export const buildLectureSubmitPayload = (
  formData,
  { fallbackClassId, fallbackOfferingId, fallbackTermId, fallbackDay, fallbackSlot }
) => ({
  classId: formData.classId || fallbackClassId,
  subjectOfferingId: formData.subjectOfferingId || fallbackOfferingId,
  termId: formData.termId || fallbackTermId,
  // Keep an intentional "no teacher" selection as null.
  teacherId: formData.teacherId ? formData.teacherId : null,
  dayOfWeek: normalizeDay(formData.dayOfWeek || fallbackDay),
  slot: Number(formData.slot || fallbackSlot),
});

export const isLecturePayloadComplete = (payload) =>
  Boolean(
    payload?.classId &&
      payload?.subjectOfferingId &&
      payload?.termId &&
      payload?.dayOfWeek &&
      payload?.slot
  );
