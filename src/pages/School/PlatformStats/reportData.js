import { api } from "@/APIs/Axios";
import { toArabicDigits } from "@/utils/arabicDigits";

export const statuses = {
  approved: "المعتمد",
  pending: "المرسل للاعتماد",
  needs_revision: "يحتاج تعديل",
  draft: "مسودة",
};

const preparationMetrics = {
  lessons: "الدروس",
  activities: "الأنشطة",
  enrichments: "الإثراءات",
  quizzes: "الاختبارات",
  homework: "الواجبات",
};

export const preparationColumns = [
  { key: "teacherName", header: "المعلمة", width: 32 },
  { key: "specialization", header: "التخصص", width: 22 },
  ...Object.entries(preparationMetrics).map(([key, header]) => ({ key, header })),
];

const remoteMetrics = {
  remote: "تعليم عن بُعد",
  days: "الأيام",
  lessons: "عدد الحصص",
  remoteLessons: "الحصص عن بُعد",
  lessonsWithLink: "الحصص التي بها رابط",
  teachersExpected: "المعلمات المتوقع حضورهن",
  teacherDaysExpected: "أيام الحضور المتوقعة",
  teacherDaysCheckedIn: "أيام حضور المعلمات",
<<<<<<< HEAD
  teacherDaysAbsentExcused: "أيام غياب المعلمات بعذر",
  teacherDaysAbsentUnexcused: "أيام غياب المعلمات بدون عذر",
  daysExpected: "أيام الحضور المتوقعة",
  daysCheckedIn: "أيام الحضور المسجّلة",
  daysAbsentExcused: "أيام الغياب بعذر",
  daysAbsentUnexcused: "أيام الغياب بدون عذر",
=======
  daysExpected: "أيام الحضور المتوقعة",
  daysCheckedIn: "أيام الحضور المسجّلة",
>>>>>>> 14e9be0f6b7a0cd36c4662488e7cb7dec3e25a35
  remoteCheckIns: "مرات تسجيل الحضور عن بُعد",
  students: "عدد الطالبات",
  studentDays: "أيام الطالبات",
  studentAbsences: "غياب الطالبات",
  studentAttendanceRate: "نسبة حضور الطالبات",
  participationRows: "سجلات المشاركة",
  participationRate: "نسبة المشاركة",
  homeworkAssigned: "الواجبات المكلّف بها",
  homeworkSubmissions: "الواجبات المسلّمة",
  homeworkSubmitters: "الطالبات المشاركات في الواجبات",
  examsOpen: "الاختبارات المتاحة",
  examAttempts: "محاولات الاختبارات",
  examTakers: "الطالبات المشاركات في الاختبارات",
};

export const breakdowns = {
  byDay: { label: "حسب اليوم", key: "date", header: "اليوم" },
  byClass: { label: "حسب الفصل", key: "className", header: "الفصل" },
  byTeacher: { label: "حسب المعلمة", key: "name", header: "المعلمة" },
};

export const metricViews = {
  overview: {
    label: "أهم المؤشرات",
<<<<<<< HEAD
    keys: ["lessons", "lessonsWithLink", "teacherDaysCheckedIn", "teacherDaysAbsentExcused",
      "teacherDaysAbsentUnexcused", "daysCheckedIn",
=======
    keys: ["lessons", "lessonsWithLink", "teacherDaysCheckedIn", "daysCheckedIn",
>>>>>>> 14e9be0f6b7a0cd36c4662488e7cb7dec3e25a35
      "studentAttendanceRate", "participationRate", "homeworkSubmissions", "examAttempts"],
  },
  lessons: {
    label: "الحصص",
    keys: ["remote", "days", "lessons", "remoteLessons", "lessonsWithLink"],
  },
  attendance: {
    label: "الحضور",
<<<<<<< HEAD
    keys: ["teachersExpected", "teacherDaysExpected", "teacherDaysCheckedIn", "teacherDaysAbsentExcused",
      "teacherDaysAbsentUnexcused", "daysExpected", "daysCheckedIn", "daysAbsentExcused", "daysAbsentUnexcused",
      "remoteCheckIns", "students", "studentDays", "studentAbsences", "studentAttendanceRate"],
=======
    keys: ["teachersExpected", "teacherDaysExpected", "teacherDaysCheckedIn", "daysExpected",
      "daysCheckedIn", "remoteCheckIns", "students", "studentDays", "studentAbsences", "studentAttendanceRate"],
>>>>>>> 14e9be0f6b7a0cd36c4662488e7cb7dec3e25a35
  },
  engagement: {
    label: "التفاعل",
    keys: ["participationRows", "participationRate", "homeworkAssigned", "homeworkSubmissions",
      "homeworkSubmitters", "examsOpen", "examAttempts", "examTakers"],
  },
  all: { label: "كل المؤشرات", keys: Object.keys(remoteMetrics) },
};

const dateFormatter = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(String(value).slice(0, 10));
  return Number.isNaN(date.getTime()) ? "" : toArabicDigits(dateFormatter.format(date));
}

export function monthRange(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return { from: month + "-01", to: month + "-" + lastDay };
}

export const formatValue = (value) => value == null ? "—" : toArabicDigits(value);
export const formatRate = (value) => value == null
  ? "—"
  : toArabicDigits(String(value)).replace(".", "٫") + "٪";

export function displayCell(key, value) {
  if (key === "date") return formatDate(value) || "—";
  if (key === "remote" && typeof value === "boolean") return value ? "نعم" : "لا";
  if (key.endsWith("Rate")) return formatRate(value);
  return formatValue(value);
}

export async function fetchPlatformReport(tab, params, signal) {
  const endpoint = tab === "remote" ? "/remote-learning/stats" : "/preparation/stats";
  const { data: payload } = await api.get(endpoint, { params, signal });
  if (payload?.status === false) throw new Error(payload.message);
  const data = payload?.data;
  if (!formatDate(data?.from) || !formatDate(data?.to)) {
    throw new Error("تعذر قراءة فترة التقرير");
  }
  const period = { from: data.from, to: data.to, termName: data.termName };
  if (tab === "preparation") {
    if (!Array.isArray(data.rows)) throw new Error("تعذر قراءة بيانات تحضير المعلمات");
    return { period, teachers: data.rows };
  }
  const { days, totals, byDay, byClass, byTeacher } = data;
  if (typeof days !== "number" || !totals || ![byDay, byClass, byTeacher].every(Array.isArray)) {
    throw new Error("تعذر قراءة بيانات الحصص والحضور والتفاعل");
  }
  const { teacherDaysCheckedIn, teacherDaysExpected } = totals;
  const teacherAttendanceRate = teacherDaysExpected > 0 && typeof teacherDaysCheckedIn === "number"
    ? Math.round(1000 * teacherDaysCheckedIn / teacherDaysExpected) / 10
    : null;
  return { period, summary: { ...totals, days, teacherAttendanceRate }, byDay, byClass, byTeacher };
}

export function remoteTable(report, breakdown, view = "all") {
  const { key, header } = breakdowns[breakdown];
  const rows = report?.[breakdown] ?? [];
  const columns = [{ key, header, width: 26 }];
  for (const metric of metricViews[view].keys) {
    if (rows.some((row) => Object.hasOwn(row, metric))) {
      columns.push({ key: metric, header: remoteMetrics[metric] });
    }
  }
  return { rows, columns };
}

export function preparationTable(teachers, selected, includeExams, sort) {
  const rows = teachers.map((teacher) => {
    const teacherName = teacher.name ?? "";
    const row = {
      teacherName: teacherName + (teacher.left ? " (منتهية خدمتها)" : ""),
      specialization: teacher.specialization ?? "",
    };
    for (const key of Object.keys(preparationMetrics)) {
      row[key] = selected.reduce((sum, status) =>
        sum + (teacher[key]?.[status] ?? 0), 0);
    }
    row.preparationQuizzes = row.quizzes;
    row.examQuizzes = Number(teacher.exams?.quiz ?? 0) + Number(teacher.exams?.final ?? 0);
    if (includeExams) row.quizzes += row.examQuizzes;
    return row;
  });

  rows.sort((a, b) => {
    const first = a[sort.key];
    const second = b[sort.key];
    const compare = typeof first === "number"
      ? first - second
      : first.localeCompare(second, "ar", { numeric: true });
    return sort.direction === "asc" ? compare : -compare;
  });

  const totals = { teacherName: "الإجمالي" };
  for (const key of Object.keys(preparationMetrics)) {
    totals[key] = rows.reduce((sum, row) => sum + row[key], 0);
  }
  return { rows, totals, columns: preparationColumns };
}
