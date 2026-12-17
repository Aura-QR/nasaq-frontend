import { format } from "date-fns";
import { ROLES } from "../../shared/auth/roles.js";

export const PASSWORD_RESET_ROLES = [
  ROLES.OWNER,
  ROLES.SUPERVISOR,
  ROLES.MANAGER,
  ROLES.SUPER_ADMIN,
];

export const canRoleSetPassword = (role) => PASSWORD_RESET_ROLES.includes(role);

export const decrementPaginationTotal = (previousPagination) => {
  if (!previousPagination) {
    return previousPagination;
  }

  return {
    ...previousPagination,
    totalDocs: Math.max(0, (previousPagination.totalDocs || 1) - 1),
  };
};

// ---------------- Students ----------------

export const STUDENT_TABLE_HEADERS = [
  "اسم الطالب",
  "تاريخ الميلاد",
  "السنة الدراسية",
  "الفصل",
  "رقم الهاتف",
  "الحالة",
];

export const STUDENT_TABLE_BODY = [
  "name",
  "birthdate",
  "academicYear",
  "roomNumber",
  "phone",
  "status",
];

export const getReferenceId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value?._id || value?.id || "").trim();
  }

  return String(value).trim();
};

export const extractEnrollmentItems = (response) => {
  const candidates = [response, response?.data, response?.data?.data];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }

    if (candidate && typeof candidate === "object") {
      const list = [
        candidate.docs,
        candidate.items,
        candidate.results,
        candidate.enrollments,
        candidate.data,
      ].find(Array.isArray);

      if (list) return list;
    }
  }

  return [];
};

export const getCurrentEnrollment = (student) => {
  const direct =
    student?.currentEnrollment ||
    student?.latestEnrollment ||
    student?.enrollment;

  if (direct) return direct;

  if (Array.isArray(student?.enrollments) && student.enrollments.length) {
    return [...student.enrollments].sort((first, second) => {
      const firstDate =
        new Date(first?.enrolledAt || first?.createdAt || 0).getTime() || 0;
      const secondDate =
        new Date(second?.enrolledAt || second?.createdAt || 0).getTime() || 0;

      return secondDate - firstDate;
    })[0];
  }

  return null;
};

export const getStudentClass = (student) => {
  const enrollment = getCurrentEnrollment(student);

  const candidates = [
    enrollment?.class,
    typeof enrollment?.classId === "object" ? enrollment.classId : null,
    student?.class,
    typeof student?.classId === "object" ? student.classId : null,
  ].filter(Boolean);

  return candidates[0] || null;
};

export const getStudentAcademicYearLabel = (student) => {
  const enrollment = getCurrentEnrollment(student);
  const classData = getStudentClass(student);

  const candidates = [
    enrollment?.academicYear,
    enrollment?.academicYearId,
    classData?.academicYear,
    classData?.academicYearId,
    student?.academicYear,
    student?.academicYearId,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && !/^[a-f\d]{24}$/i.test(candidate)) {
      return candidate;
    }

    if (candidate && typeof candidate === "object") {
      const value = candidate.name || candidate.label || candidate.year;
      if (value) return value;
    }
  }

  return "—";
};

export const getStudentClassLabel = (student) => {
  const classData = getStudentClass(student);

  if (!classData) {
    return "لا يوجد";
  }

  const className =
    classData.name || classData.roomNumber || classData.className || "";

  const gender =
    classData.gender === "male"
      ? "بنين"
      : classData.gender === "female"
        ? "بنات"
        : classData.gender === "both"
          ? "مشترك"
          : "";

  if (!className) {
    return "فصل مسجل";
  }

  return [className, gender].filter(Boolean).join(" - ");
};

export const safeFormatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : format(date, "dd/MM/yyyy");
};

export const mapStudents = (data = []) =>
  data.map((item) => ({
    id: item._id || item.id,
    isUnplaced: item?.isUnplaced === true,
    birthdate: safeFormatDate(item.birthDate),
    name: [item.firstName, item.fatherName, item.familyName]
      .filter(Boolean)
      .join(" "),
    academicYear: getStudentAcademicYearLabel(item),
    phone: item.phoneNumber || item.phone || "—",
    status: item.isActive ? "نشط" : "غير نشط",
    roomNumber: getStudentClassLabel(item),
  }));

export const computeStudentStats = (items = [], pagination = null) => {
  const activeStudents = items.filter((item) => item.status === "نشط").length;

  const visibleClasses = new Set(
    items
      .map((item) => item.roomNumber)
      .filter((value) => value && value !== "لا يوجد" && value !== "—")
  ).size;

  return {
    total: pagination?.totalDocs ?? items.length,
    visible: items.length,
    active: activeStudents,
    classes: visibleClasses,
  };
};

export const buildStudentCsvData = (items = []) =>
  items.map(
    ({
      name,
      birthdate,
      academicYear: year,
      roomNumber,
      phone,
      status: studentStatus,
    }) => ({
      "اسم الطالب": name,
      "تاريخ الميلاد": birthdate,
      "السنة الدراسية": year,
      الفصل: roomNumber,
      "رقم الهاتف": phone,
      الحالة: studentStatus,
    })
  );

// ---------------- Teachers ----------------

export const TEACHER_TABLE_HEADERS = [
  "اسم المعلم",
  "رقم الهاتف",
  "البريد الإلكتروني",
  "المواد الدراسية",
  "الحالة",
];

export const TEACHER_TABLE_BODY = [
  "name",
  "phone",
  "email",
  "subjects",
  "status",
];

export const getTeacherSubjects = (teacher) => {
  const subjects =
    Array.isArray(teacher?.subjects) && teacher.subjects.length > 0
      ? teacher.subjects
      : Array.isArray(teacher?.subject)
        ? teacher.subject
        : [];

  if (subjects.length > 0) {
    return subjects
      .map(
        (subject) => subject?.subjectName || subject?.name || subject?.title
      )
      .filter(Boolean);
  }

  const offerings = Array.isArray(teacher?.subjectOfferings)
    ? teacher.subjectOfferings
    : [];

  return offerings
    .map((offering) => {
      const subject = offering?.subjectId || offering?.subject;
      return subject?.subjectName || subject?.name || subject?.title;
    })
    .filter(Boolean);
};

export const mapTeachers = (data = []) =>
  data.map((teacher) => {
    const subjectNames = getTeacherSubjects(teacher);

    const teacherName =
      teacher?.name ||
      [teacher?.firstName, teacher?.fatherName, teacher?.familyName]
        .filter(Boolean)
        .join(" ");

    return {
      id: teacher?._id,
      name: teacherName || "—",
      phone: teacher?.phoneNumber || teacher?.phone || "—",
      email: teacher?.email || "—",
      subjects: subjectNames.length > 0 ? subjectNames.join(" - ") : "لا يوجد",
      subjectNames,
      status: teacher?.isActive ? "نشط" : "غير نشط",
      // Ended and still switched off, as the server reads it. A teacher who
      // was switched back on after «إنهاء الخدمة» is working again, and her
      // service must be endable a second time.
      serviceEnded: Boolean(teacher?.serviceEndedAt) && teacher?.isActive === false,
    };
  });

export const computeTeacherStats = (items = [], currentPagination = null) => {
  const activeTeachers = items.filter(
    (teacher) => teacher.status === "نشط"
  ).length;

  const visibleSubjects = new Set(
    items.flatMap((teacher) => teacher.subjectNames || [])
  ).size;

  return {
    total: currentPagination?.totalDocs ?? items.length,
    visible: items.length,
    active: activeTeachers,
    subjects: visibleSubjects,
  };
};

export const buildTeacherCsvData = (items = []) =>
  items.map((teacher) => ({
    "اسم المعلم": teacher.name,
    "رقم الهاتف": teacher.phone,
    "البريد الإلكتروني": teacher.email,
    "المواد الدراسية": teacher.subjects,
    الحالة: teacher.status,
  }));

// ---------------- Subjects ----------------

export const SUBJECT_TABLE_HEADERS = [
  "اسم المادة",
  "كود المادة",
  "حالة الترحيل",
];

export const SUBJECT_TABLE_BODY = [
  "subjectName",
  "subjectCode",
  "promotionRequirement",
];

export const mapSubjects = (data = []) =>
  data.map((subject) => ({
    id: subject?._id,
    subjectName: subject?.subjectName || "—",
    subjectCode: subject?.subjectCode || "بدون كود",
    isRequiredForPromotion: subject?.isRequiredForPromotion !== false,
    isActivity: subject?.isActivity === true,
    promotionRequirement:
      subject?.isActivity === true
        ? "نشاط غير دراسي"
        : subject?.isRequiredForPromotion === false
          ? "مادة اختيارية"
          : "مادة أساسية",
  }));

export const computeSubjectStats = (items = [], currentPagination = null) => {
  const required = items.filter((item) => item.isRequiredForPromotion).length;

  return {
    total: currentPagination?.totalDocs ?? items.length,
    visible: items.length,
    required,
    elective: items.length - required,
  };
};

export const buildSubjectCsvData = (items = []) =>
  items.map((subject) => ({
    "اسم المادة": subject.subjectName,
    "كود المادة":
      subject.subjectCode === "بدون كود" ? "" : subject.subjectCode,
    "حالة الترحيل": subject.promotionRequirement,
  }));

export const FILTER_PAPER_SX = {
  mb: 1.25,
  px: { xs: 1.5, md: 1.75 },
  py: { xs: 1.4, md: 1.55 },
  border: "1px solid rgba(36,74,112,0.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream)",
  boxShadow: "0 9px 22px rgba(18,47,77,0.05)",
  transition:
    "transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease",

  "&:hover": {
    transform: "translateY(-2px)",
    borderColor: "rgba(36,74,112,0.13)",
    boxShadow: "0 15px 30px rgba(18,47,77,0.085)",
  },

  "& .MuiFormControl-root": {
    width: "100%",
    margin: 0,
  },

  "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
    minHeight: 48,
    height: 48,
    backgroundColor: "var(--color-white)",
    borderRadius: "13px",
    fontSize: "12px",
    transition:
      "transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease",
  },

  "& .MuiInputBase-root:hover, & .MuiOutlinedInput-root:hover": {
    transform: "translateY(-1px)",
    backgroundColor: "rgba(255,255,255,0.98)",
    boxShadow: "0 7px 16px rgba(18,47,77,0.07)",
  },

  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(36,74,112,0.13)",
  },

  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(36,74,112,0.25)",
  },

  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderWidth: "1px",
    borderColor: "var(--color-gold)",
  },

  "& .MuiOutlinedInput-root.Mui-focused": {
    transform: "translateY(-1px)",
    boxShadow: "0 0 0 3px rgba(211,164,79,0.12)",
  },

  "& .MuiInputLabel-root": {
    top: 0,
    right: 14,
    left: "auto",
    px: 0.7,
    color: "var(--color-muted)",
    backgroundColor: "var(--color-cream)",
    fontSize: "11px",
    fontWeight: 700,
    lineHeight: 1.4,
    transform: "translateY(-50%) scale(0.92)",
    transformOrigin: "top right",
    zIndex: 2,
    pointerEvents: "none",
    transition: "color 180ms ease, background-color 180ms ease",
  },

  "& .MuiInputLabel-root.MuiInputLabel-shrink": {
    transform: "translateY(-50%) scale(0.92)",
  },

  "& .MuiInputLabel-root.Mui-focused": {
    color: "var(--color-gold-dark)",
    backgroundColor: "var(--color-cream)",
  },

  "& .MuiOutlinedInput-notchedOutline legend": {
    width: 0,
    maxWidth: 0,
    padding: 0,
  },

  "& .MuiInputBase-input": {
    py: 0.8,
    px: 1.5,
    fontSize: "12px",
  },

  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    minHeight: "unset !important",
    py: "0 !important",
  },

  "& .MuiSvgIcon-root": {
    fontSize: "20px",
  },
};

export const HEADER_OUTLINED_BTN_SX = {
  width: { xs: "100%", sm: "auto" },
  minHeight: 42,
  px: 1.8,
  borderRadius: "12px",
  color: "var(--color-navy)",
  backgroundColor: "rgba(255, 252, 247, 0.84)",
  borderColor: "rgba(36, 74, 112, 0.16)",
  boxShadow: "none",
  transition:
    "transform 180ms ease, box-shadow 180ms ease, color 180ms ease, background-color 180ms ease, border-color 180ms ease",
  fontSize: "12px",
  fontWeight: 800,
  whiteSpace: "nowrap",
  textTransform: "none",
  "& .MuiButton-startIcon": { marginLeft: "7px", marginRight: 0 },
  "& svg": { fontSize: "18px" },
  "&:hover": {
    color: "var(--color-gold-dark)",
    backgroundColor: "var(--color-gold-soft)",
    borderColor: "rgba(211, 164, 79, 0.42)",
    boxShadow: "0 7px 16px rgba(18, 47, 77, 0.08)",
    transform: "translateY(-1px)",
  },
  "&.Mui-disabled": {
    color: "rgba(126, 135, 145, 0.65)",
    backgroundColor: "rgba(240, 237, 230, 0.64)",
    borderColor: "rgba(36, 74, 112, 0.08)",
  },
};
