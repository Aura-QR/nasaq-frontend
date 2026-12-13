import PersonnelCheckIn from "@/components/Attendance/PersonnelCheckIn/PersonnelCheckIn";
import {
  checkInStaffAttendance,
  checkOutStaffAttendance,
  fetchMyStaffAttendance,
  fetchStaffAttendanceSettings,
  fetchStaffLeaveRequests,
  returnFromLeaveStaff,
} from "@/APIs/school/staffAttendance";

const staffCheckInConfig = {
  mode: "staff",
  defaultDisplayName: "المستخدم",
  wrapInContainer: true,
  showHeaderNotificationBell: false,
  useSchoolTimezone: true,
  requiresSelfEnabledSetting: true,
  selfEnabledSettingKey: "staffCheckInEnabled",
  nestedApiRecord: true,
  lateReasonEventDetail: { source: "staff" },
  api: {
    fetchSettings: fetchStaffAttendanceSettings,
    fetchHistory: fetchMyStaffAttendance,
    fetchMyStats: null,
    checkIn: checkInStaffAttendance,
    checkOut: checkOutStaffAttendance,
    loadTodayLeaves: ({ today, ownId }) =>
      fetchStaffLeaveRequests({
        date: today,
        status: "approved",
        staffId: ownId || undefined,
      }),
    returnFromLeave: returnFromLeaveStaff,
  },
};

const StaffAttendance = () => <PersonnelCheckIn config={staffCheckInConfig} />;

export default StaffAttendance;
