import PersonnelAttendanceAdmin from "@/pages/School/PersonnelAttendance/PersonnelAttendanceAdmin";
import { staffAttendanceConfig } from "@/pages/School/PersonnelAttendance/configs/staffAttendanceConfig";

const StaffAttendanceAdmin = () => (
  <PersonnelAttendanceAdmin config={staffAttendanceConfig} />
);

export default StaffAttendanceAdmin;
