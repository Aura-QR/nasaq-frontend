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
  days: "الأيام",
  lessons: "عدد الحصص",
  lessonsWithLink: "الحصص التي بها رابط",
  teacherPresentDays: "أيام حضور المعلمات",
  teacherExpectedDays: "أيام الحضور المتوقعة",
  teacherRemoteDays: "أيام حضور المعلمات عن بُعد",
  teacherAttendanceRate: "نسبة حضور المعلمات",
  studentAttendanceRate: "نسبة حضور الطالبات",
  homeworkSubmitted: "الواجبات المسلّمة",
  homeworkStudents: "الطالبات المشاركات في الواجبات",
  quizzesCompleted: "الاختبارات المُنجزة",
  participationRate: "نسبة المشاركة",
};

export const breakdowns = {
  byDay: { label: "حسب اليوم", key: "date", header: "اليوم" },
  byClass: { label: "حسب الفصل", key: "className", header: "الفصل" },
  byTeacher: { label: "حسب المعلمة", key: "teacherName", header: "المعلمة" },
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
  if (key.endsWith("Rate")) return formatRate(value);
  return formatValue(value);
}

// Keep response field mapping here so it can be aligned with the backend contract.
export async function fetchPlatformReport(tab, params, signal) {
  const endpoint = tab === "remote" ? "/remote-learning/stats" : "/preparation/stats";
  const { data: payload } = await api.get(endpoint, { params, signal });
  if (payload?.status === false) throw new Error(payload.message);
  const data = payload?.data ?? payload;
  const period = data?.period ?? data?.range ?? data;
  if (!formatDate(period?.from) || !formatDate(period?.to)) {
    throw new Error("تعذر قراءة فترة التقرير");
  }
  if (tab === "preparation") {
    const teachers = data.teachers ?? data.byTeacher;
    if (!Array.isArray(teachers)) throw new Error("تعذر قراءة بيانات تحضير المعلمات");
    return { period, teachers };
  }
  const summary = data.summary ?? data.totals ?? data;
  if (typeof summary.days !== "number" || Object.keys(breakdowns).some((key) => !Array.isArray(data[key]))) {
    throw new Error("تعذر قراءة بيانات الحصص والحضور والتفاعل");
  }
  return { ...data, period, summary };
}

export function remoteTable(report, breakdown) {
  const { key, header } = breakdowns[breakdown];
  const rows = report?.[breakdown] ?? [];
  const columns = [{ key, header, width: 26 }];
  for (const [metric, label] of Object.entries(remoteMetrics)) {
    if (rows.some((row) => Object.hasOwn(row, metric))) {
      columns.push({ key: metric, header: label });
    }
  }
  return { rows, columns };
}

export function preparationTable(teachers, selected, includeExams, search, sort) {
  const query = search.trim().toLocaleLowerCase("ar");
  const rows = teachers.map((teacher) => {
    const teacherName = teacher.teacherName ?? teacher.name ?? "";
    const counts = teacher.byStatus ?? teacher.counts ?? teacher;
    const row = {
      teacherName: teacherName + (teacher.left ? " (منتهية خدمتها)" : ""),
      specialization: teacher.specialization ?? "",
      matchesSearch: teacherName.toLocaleLowerCase("ar").includes(query),
    };
    for (const key of Object.keys(preparationMetrics)) {
      row[key] = selected.reduce((sum, status) =>
        sum + Number(counts[status]?.[key] ?? counts[key]?.[status] ?? 0), 0);
    }
    row.preparationQuizzes = row.quizzes;
    row.examQuizzes = Number(teacher.exams?.quiz ?? 0) + Number(teacher.exams?.final ?? 0);
    if (includeExams) row.quizzes += row.examQuizzes;
    return row;
  }).filter((row) => row.matchesSearch);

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
