import PersonnelAttendanceAdmin from "@/pages/School/PersonnelAttendance/PersonnelAttendanceAdmin";
import { teacherAttendanceConfig } from "@/pages/School/PersonnelAttendance/configs/teacherAttendanceConfig";

const TeacherAttendanceAdmin = () => (
  <PersonnelAttendanceAdmin config={teacherAttendanceConfig} />
);

export default TeacherAttendanceAdmin;
