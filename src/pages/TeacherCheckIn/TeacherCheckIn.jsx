import PersonnelCheckIn from "@/components/Attendance/PersonnelCheckIn/PersonnelCheckIn";
import {
  checkInTeacherAttendance,
  checkOutTeacherAttendance,
  fetchMyAttendanceStats,
  fetchMyTeacherAttendance,
  returnFromLeaveTeacher,
} from "@/APIs/school/teacherAttendance";
import { fetchLeaveRequests } from "@/APIs/school/duty";

const teacherCheckInConfig = {
  mode: "teacher",
  defaultDisplayName: "المعلم",
  wrapInContainer: false,
  showHeaderNotificationBell: true,
  useSchoolTimezone: false,
  requiresSelfEnabledSetting: false,
  nestedApiRecord: false,
  lateReasonEventDetail: null,
  api: {
    fetchHistory: fetchMyTeacherAttendance,
    fetchMyStats: fetchMyAttendanceStats,
    checkIn: checkInTeacherAttendance,
    checkOut: checkOutTeacherAttendance,
    loadTodayLeaves: ({ today }) =>
      fetchLeaveRequests({ date: today, status: "approved" }),
    returnFromLeave: returnFromLeaveTeacher,
  },
};

const TeacherCheckIn = () => <PersonnelCheckIn config={teacherCheckInConfig} />;

export default TeacherCheckIn;
