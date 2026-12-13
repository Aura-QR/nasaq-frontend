import { getSchoolTeachers } from "@/APIs/school/teachers";
import {
  createManualTeacherAttendance,
  deleteTeacherAttendance,
  fetchAbsentTeachers,
  fetchTeacherAttendanceAdmin,
  fetchTeacherAttendanceSettings,
  fetchTeacherAttendanceSummary,
  fetchTeacherAttendanceToday,
  updateTeacherAttendance,
  updateTeacherAttendanceSettings,
} from "@/APIs/school/teacherAttendance";
import {
  getTeacherEntity,
  getTeacherName,
  normalizeId,
} from "../attendanceAdmin.logic";

export const teacherAttendanceConfig = {
  mode: "teacher",
  permissionModule: "teacherAttendance",
  settingsFlagKey: "teacherCheckInEnabled",
  personFieldKey: "teacherId",
  directoryExtractKey: "teachers",
  absentExtractKey: "absentTeachers",
  absentFallbackToArray: true,
  summaryTotalKey: "totalTeachers",
  allowManualCheckOut: false,
  preventSelfActions: false,
  useDailyDatePicker: true,
  useTermDefaultRange: true,
  supportsQueryParams: true,
  hidePaginationOnTodayFilter: true,
  syncSummaryRangeOnTimezone: false,
  getPersonId: normalizeId,
  getPersonName: getTeacherName,
  getDeleteTargetName: (record) => getTeacherName(getTeacherEntity(record || {})),
  api: {
    fetchSettings: fetchTeacherAttendanceSettings,
    updateSettings: updateTeacherAttendanceSettings,
    fetchDirectory: () => getSchoolTeachers({ page: 1, limit: 1000 }),
    fetchAbsent: fetchAbsentTeachers,
    fetchRecords: fetchTeacherAttendanceAdmin,
    fetchSummary: fetchTeacherAttendanceSummary,
    fetchTodayStats: fetchTeacherAttendanceToday,
    createManual: createManualTeacherAttendance,
    updateRecord: updateTeacherAttendance,
    deleteRecord: deleteTeacherAttendance,
  },
  labels: {
    pageTitle: "حضور المعلمين",
    pageSubtitle:
      "إعداد التسجيل الذاتي ومراجعة سجل حضور المعلمين والإدخالات اليدوية والتقارير.",
    todayChipLabel: "التاريخ المحدد",
    personLabel: "المعلم",
    personPlaceholder: "اختر المعلم",
    selectPersonError: "اختر المعلم",
    loadRecordsError: "تعذر تحميل سجل حضور المعلمين",
    loadSummaryError: "تعذر تحميل تقرير حضور المعلمين",
    loadDirectoryError: null,
    settings: {
      toggleTitle: "تفعيل الحضور والانصراف الذاتي للمعلمين",
      toggleDescription:
        "هنا يتم تفعيل حضور المعلمين فقط. موقع المدرسة ونطاق التحقق والشبكة وجدول الدوام يتم ضبطهم مرة واحدة من إعدادات المدرسة.",
      saveButton: "حفظ تفعيل المعلمين",
      missingLocationError:
        "حدد موقع المدرسة من إعدادات المدرسة أولًا قبل تفعيل حضور المعلمين.",
      saveError: "تعذر حفظ إعداد حضور المعلمين",
      saveSuccess: "تم حفظ إعداد حضور المعلمين",
    },
    absent: {
      absentCountTitle: (count) => `${count} معلم دون سجل حضور في التاريخ المحدد`,
      offDaySubtitle: "لا يتم احتساب غياب المعلمين في يوم الإجازة",
      allPresentEmpty: "جميع المعلمين لديهم سجل حضور في التاريخ المحدد.",
    },
  },
};
