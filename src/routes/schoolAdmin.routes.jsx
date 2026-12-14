import { lazy } from "react";
import { Route } from "react-router-dom";

import RoleRoute from "@/shared/guards/RoleRoute";
import RequirePermission from "@/components/RequirePermission";
import { ROLES, SCHOOL_ADMIN_ROLES } from "@/shared/auth/roles";

const SchoolDeleteRequest = lazy(() => import("@/pages/SchoolSettings/SchoolDeleteRequest"));
const SchoolManagersList = lazy(() => import("@/pages/SchoolManagers/List"));
const StaffMembers = lazy(() => import("@/pages/StaffMembers/StaffMembers"));
const SchoolManagerAdd = lazy(() => import("@/pages/SchoolManagers/Add"));
const SchoolPermissions = lazy(() => import("@/pages/SchoolPermissions/SchoolPermissions"));
const CurriculumManagement = lazy(() => import("@/pages/School/Curriculum/CurriculumManagement"));

const AnnouncementsManagement = lazy(() => import("@/pages/Announcements/AnnouncementsManagement"));
const SchoolDashboard = lazy(() => import("@/pages/SchoolDashboard/SchoolDashboard"));
const SubjectOfferings = lazy(() => import("@/pages/SubjectOfferings/SubjectOfferings"));
const TeacherConstraints = lazy(() => import("@/pages/TeacherConstraints/TeacherConstraints"));
const AbsenceExcuses = lazy(() => import("@/pages/AbsenceExcuses/AbsenceExcuses"));
const LateReasons = lazy(() => import("@/pages/LateReasons/LateReasons"));
const EarlyLeaves = lazy(() => import("@/pages/School/Attendance/EarlyLeaves"));
const TeacherAbsenceExcuses = lazy(() => import("@/pages/TeacherAbsenceExcuses/TeacherAbsenceExcuses"));
const ClassRound = lazy(() => import("@/pages/ClassRound/ClassRound"));
const LessonObservations = lazy(() => import("@/pages/LessonObservations/LessonObservations"));
const Terms = lazy(() => import("@/pages/School/Terms/Terms"));
const SchoolSettings = lazy(() => import("@/pages/SchoolSettings/SchoolSettings"));
const TeacherAttendanceAdmin = lazy(() => import("@/pages/School/TeacherAttendance/TeacherAttendanceAdmin"));
const DailyTrackingReport = lazy(() => import("@/pages/DailyTrackingReport/DailyTrackingReport"));
const StaffAttendanceAdmin = lazy(() => import("@/pages/School/StaffAttendance/StaffAttendanceAdmin"));
const StaffLateReasons = lazy(() => import("@/pages/StaffLateReasons/StaffLateReasons"));
const StaffLeaveRequests = lazy(() => import("@/pages/StaffLeaveRequests/StaffLeaveRequests"));
const StaffAbsenceExcuses = lazy(() => import("@/pages/StaffAbsenceExcuses/StaffAbsenceExcuses"));
const CoverageBoard = lazy(() => import("@/pages/School/Duty/CoverageBoard"));
const LeaveRequests = lazy(() => import("@/pages/School/Duty/LeaveRequests"));
const CoverReport = lazy(() => import("@/pages/School/Duty/CoverReport"));

const MyCover = lazy(() => import("@/pages/School/Duty/MyCover"));
const TeacherAttendance = lazy(() => import("@/pages/TeacherAttendance/TeacherAttendance"));

const StaffAttendance = lazy(() => import("@/pages/StaffAttendance/StaffAttendance"));
const MyStaffAbsenceExcuses = lazy(() => import("@/pages/StaffAbsenceExcuses/MyStaffAbsenceExcuses"));

const renderRouteConfig = ({ path, Component, props, permission, element }) => {
  const content = element ?? <Component {...props} />;
  return (
    <Route
      key={path}
      path={path}
      element={
        permission ? (
          <RequirePermission module={permission.module} operation={permission.operation}>
            {content}
          </RequirePermission>
        ) : (
          content
        )
      }
    />
  );
};

export const OWNER_ONLY_ROUTES = [
  { path: "/school/delete-request", Component: SchoolDeleteRequest },
];

export const MANAGER_ADMIN_ROUTES = [
  { path: "/school/managers", Component: SchoolManagersList },
  // Service staff are managed by the same people as managers, on a
  // screen of their own so they never appear in the managers list.
  { path: "/school/staff-members", Component: StaffMembers },
];

export const OWNER_SUPERVISOR_ROUTES = [
  { path: "/school/managers/add", Component: SchoolManagerAdd },
  { path: "/school/permissions", Component: SchoolPermissions },
];

export const CURRICULUM_ADMIN_ROUTES = [
  { path: "/school/curriculum", Component: CurriculumManagement },
];

export const buildSchoolAdminRoutesConfig = ({ RemoteLearningRoutes }) => [
  {
    path: "/school/announcements",
    Component: AnnouncementsManagement,
    permission: { module: "announcements", operation: "read" },
  },
  { path: "/school/dashboard", Component: SchoolDashboard },
  { path: "/subject-offerings", Component: SubjectOfferings },
  { path: "/school/teacher-constraints", Component: TeacherConstraints },
  {
    path: "/school/absence-excuses",
    Component: AbsenceExcuses,
    permission: { module: "attendance", operation: "read" },
  },
  {
    path: "/school/late-reasons",
    Component: LateReasons,
    permission: { module: "teacherAttendance", operation: "read" },
  },
  {
    path: "/school/early-leaves",
    Component: EarlyLeaves,
    permission: { module: "attendance", operation: "update" },
  },
  {
    path: "/school/teacher-absence-excuses",
    Component: TeacherAbsenceExcuses,
    permission: { module: "teacherAttendance", operation: "read" },
  },
  { path: "/school/class-round", Component: ClassRound },
  { path: "/school/lesson-observations", Component: LessonObservations },
  { path: "/school/terms", Component: Terms },
  { path: "/school/settings", Component: SchoolSettings },
  { path: "/school/teacher-attendance", Component: TeacherAttendanceAdmin },
  {
    path: "/school/daily-tracking",
    Component: DailyTrackingReport,
    permission: { module: "dailyTracking", operation: "read" },
  },
  { path: "/school/remote-learning", element: <RemoteLearningRoutes /> },
  { path: "/school/platform-stats", element: <RemoteLearningRoutes allowPreparation /> },
  {
    path: "/school/staff-attendance",
    Component: StaffAttendanceAdmin,
    permission: { module: "staffAttendance", operation: "read" },
  },
  {
    path: "/school/staff-late-reasons",
    Component: StaffLateReasons,
    permission: { module: "staffAttendance", operation: "read" },
  },
  {
    path: "/school/staff-leave-requests",
    Component: StaffLeaveRequests,
    permission: { module: "staffAttendance", operation: "read" },
  },
  {
    path: "/school/staff-absence-excuses",
    Component: StaffAbsenceExcuses,
    permission: { module: "staffAttendance", operation: "read" },
  },
  { path: "/school/duty", Component: CoverageBoard },
  { path: "/school/leave-requests", Component: LeaveRequests },
  { path: "/school/cover-report", Component: CoverReport },
];

export const PERSONAL_COVER_ROUTES = [
  { path: "/school/my-cover", Component: MyCover },
  { path: "/school/cover-register", Component: TeacherAttendance },
];

export const PERSONAL_STAFF_ROUTES = [
  { path: "/staff-attendance", Component: StaffAttendance },
  { path: "/staff-leave-requests", Component: StaffLeaveRequests, props: { personal: true } },
  { path: "/staff-absence-excuses", Component: MyStaffAbsenceExcuses },
];

export const ownerOnlyRoutes = (
  /* Owner-only school deletion request; no automatic deletion. */
  <Route element={<RoleRoute allowedRoles={[ROLES.OWNER]} />}>
    {OWNER_ONLY_ROUTES.map(renderRouteConfig)}
  </Route>
);

export const createSchoolAdminRoutes = ({ RemoteLearningRoutes }) => (
  <>
    <Route
      element={
        <RoleRoute
          allowedRoles={[ROLES.OWNER, ROLES.SUPERVISOR, ROLES.SUPER_ADMIN]}
        />
      }
    >
      {MANAGER_ADMIN_ROUTES.map(renderRouteConfig)}
    </Route>

    <Route element={<RoleRoute allowedRoles={[ROLES.OWNER, ROLES.SUPERVISOR]} />}>
      {OWNER_SUPERVISOR_ROUTES.map(renderRouteConfig)}
    </Route>

    <Route element={<RoleRoute allowedRoles={[ROLES.OWNER, ROLES.SUPERVISOR, ROLES.MANAGER]} />}>
      {CURRICULUM_ADMIN_ROUTES.map(renderRouteConfig)}
    </Route>

    <Route element={<RoleRoute allowedRoles={SCHOOL_ADMIN_ROLES} />}>
      {buildSchoolAdminRoutesConfig({ RemoteLearningRoutes }).map(renderRouteConfig)}
    </Route>

    <Route element={<RoleRoute allowedRoles={[ROLES.SUPERVISOR, ROLES.MANAGER]} />}>
      {PERSONAL_COVER_ROUTES.map(renderRouteConfig)}
    </Route>

    <Route
      element={
        <RoleRoute
          allowedRoles={[ROLES.MANAGER, ROLES.SUPERVISOR, ROLES.STAFF]}
        />
      }
    >
      {PERSONAL_STAFF_ROUTES.map(renderRouteConfig)}
    </Route>
  </>
);
