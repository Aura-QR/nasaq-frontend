import { Suspense, lazy } from "react";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Loading from "@/components/Loading";

// =========================
// Public Pages
// =========================
const Home = lazy(() => import("@/pages/Home/Home"));
const Login = lazy(() => import("@/pages/Login/Login"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword/ForgotPassword"));
const Register = lazy(() => import("@/pages/Register/Register"));
const Onboarding = lazy(() => import("@/pages/Onboarding/Onboarding"));
const NoAccess = lazy(() => import("@/pages/Others/NoAccess"));
const QuickPrepPrivacy = lazy(() => import("@/pages/Privacy/QuickPrepPrivacy"));
const AppPrivacy = lazy(() => import("@/pages/Privacy/AppPrivacy"));
const AccountDeletion = lazy(() => import("@/pages/Privacy/AccountDeletion"));

// =========================
// Teacher Pages
// =========================
const TeacherDashboard = lazy(() => import("@/pages/TeacherDashboard/TeacherDashboard"));
const RemoteLearningAdmin = lazy(() => import("@/pages/School/RemoteLearning/RemoteLearningAdmin"));
const PlatformStats = lazy(() => import("@/pages/School/PlatformStats/PlatformStats"));
const TeacherProjectGrading = lazy(() => import("@/pages/TeacherProjectGrading/TeacherProjectGrading"));
const TeacherHomeworkSubmissions = lazy(() => import("@/pages/TeacherHomework/TeacherHomeworkSubmissions"));
const TeacherExamGrading = lazy(() => import("@/pages/TeacherExamGrading/TeacherExamGrading"));
const TeacherExams = lazy(() => import("@/pages/TeacherExams/TeacherExams"));
const TeacherExamAdd = lazy(() => import("@/pages/TeacherExamAdd/TeacherExamAdd"));
const TeacherAttendance = lazy(() => import("@/pages/TeacherAttendance/TeacherAttendance"));
const TeacherSchedule = lazy(() => import("@/pages/TeacherSchedule/TeacherSchedule"));
const TeacherClasses = lazy(() => import("@/pages/TeacherClasses/TeacherClasses"));
const TeacherPreparations = lazy(() => import("@/pages/TeacherPreparations/TeacherPreparations"));
const PreparationAdd = lazy(() => import("@/pages/School/Preparation/Add"));
const PreparationEdit = lazy(() => import("@/pages/School/Preparation/Edit"));
const PreparationProfile = lazy(() => import("@/pages/School/Preparation/Profile"));
const TeacherLibrary = lazy(() => import("@/pages/TeacherLibrary/TeacherLibrary"));
const TeacherProfile = lazy(() => import("@/pages/TeacherProfile/TeacherProfile"));
const TeacherProjects = lazy(() => import("@/pages/TeacherProjects/TeacherProjects"));
const TeacherCheckIn = lazy(() => import("@/pages/TeacherCheckIn/TeacherCheckIn"));
const MyTeacherAbsenceExcuses = lazy(() => import("@/pages/TeacherAbsenceExcuses/MyTeacherAbsenceExcuses"));

// =========================
// School Pages
// =========================
const TeacherAttendanceAdmin = lazy(() => import("@/pages/School/TeacherAttendance/TeacherAttendanceAdmin"));
const StaffAttendanceAdmin = lazy(() => import("@/pages/School/StaffAttendance/StaffAttendanceAdmin"));
const StaffAttendance = lazy(() => import("@/pages/StaffAttendance/StaffAttendance"));
const StaffLateReasons = lazy(() => import("@/pages/StaffLateReasons/StaffLateReasons"));
const StaffLeaveRequests = lazy(() => import("@/pages/StaffLeaveRequests/StaffLeaveRequests"));
const MyStaffAbsenceExcuses = lazy(() => import("@/pages/StaffAbsenceExcuses/MyStaffAbsenceExcuses"));
const StaffAbsenceExcuses = lazy(() => import("@/pages/StaffAbsenceExcuses/StaffAbsenceExcuses"));
const CoverageBoard = lazy(() => import("@/pages/School/Duty/CoverageBoard"));
const LeaveRequests = lazy(() => import("@/pages/School/Duty/LeaveRequests"));
const CoverReport = lazy(() => import("@/pages/School/Duty/CoverReport"));
const MyCover = lazy(() => import("@/pages/School/Duty/MyCover"));
const TeacherDuty = lazy(() => import("@/pages/TeacherDuty/TeacherDuty"));

const SchoolManagersList = lazy(() => import("@/pages/SchoolManagers/List"));
const StaffMembers = lazy(() => import("@/pages/StaffMembers/StaffMembers"));
const SchoolManagerAdd = lazy(() => import("@/pages/SchoolManagers/Add"));
const AnnouncementsManagement = lazy(() => import("@/pages/Announcements/AnnouncementsManagement"));
const SchoolPermissions = lazy(() => import("@/pages/SchoolPermissions/SchoolPermissions"));

const SubjectOfferings = lazy(() => import("@/pages/SubjectOfferings/SubjectOfferings"));
const TeacherConstraints = lazy(() => import("@/pages/TeacherConstraints/TeacherConstraints"));
const AbsenceExcuses = lazy(() => import("@/pages/AbsenceExcuses/AbsenceExcuses"));
const EarlyLeaves = lazy(() => import("@/pages/School/Attendance/EarlyLeaves"));
const LateReasons = lazy(() => import("@/pages/LateReasons/LateReasons"));
const TeacherAbsenceExcuses = lazy(() => import("@/pages/TeacherAbsenceExcuses/TeacherAbsenceExcuses"));
const ClassRound = lazy(() => import("@/pages/ClassRound/ClassRound"));
const LessonObservations = lazy(() => import("@/pages/LessonObservations/LessonObservations"));
const MyObservations = lazy(() => import("@/pages/MyObservations/MyObservations"));
const SchoolSettings = lazy(() => import("@/pages/SchoolSettings/SchoolSettings"));
const SchoolDeleteRequest = lazy(() => import("@/pages/SchoolSettings/SchoolDeleteRequest"));
const SchoolDashboard = lazy(() => import("@/pages/SchoolDashboard/SchoolDashboard"));
const Terms = lazy(() => import("@/pages/School/Terms/Terms"));
const CurriculumManagement = lazy(() => import("@/pages/School/Curriculum/CurriculumManagement"));
const DailyTrackingReport = lazy(() => import("@/pages/DailyTrackingReport/DailyTrackingReport"));

// =========================
// Platform Pages
// =========================
const PlatformDashboard = lazy(() => import("@/pages/PlatformDashboard/PlatformDashboard"));
const PlatformSchools = lazy(() => import("@/pages/PlatformSchools/PlatformSchools"));
const PlatformSchoolDetails = lazy(() => import("@/pages/PlatformSchoolDetails/PlatformSchoolDetails"));

const PlatformLayout = lazy(() => import("@/layouts/PlatformLayout/PlatformLayout"));

// =========================
// Guards
// =========================
import AuthenticatedRoute from "@/shared/guards/AuthenticatedRoute";
import GuestRoute from "@/shared/guards/GuestRoute";
import RoleRoute from "@/shared/guards/RoleRoute";
import RequirePermission from "@/components/RequirePermission";

// =========================
// Roles
// =========================
import {
  ROLES,
  SCHOOL_ADMIN_ROLES,
} from "@/shared/auth/roles";

// =========================
// Modular routes
// Includes student routes
// =========================
import {
  appRoutes,
} from "@/routes";

function RemoteLearningRoutes({ allowPreparation = false }) {
  const lectures = usePermissions("lectures", "read");
  const preparation = usePermissions("preparation", "read");
  const location = useLocation();

  if (!lectures && !(allowPreparation && preparation)) {
    return <Navigate to="/no-access" replace state={{ from: location.pathname }} />;
  }
  return allowPreparation
    ? <PlatformStats canReadRemote={lectures} canReadPreparation={preparation} />
    : <RemoteLearningAdmin />;
}

const AppRouter = () => {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
      {/* =========================================================
          PUBLIC ROUTES
      ========================================================= */}

      <Route
        path="/"
        element={<Home />}
      />

      <Route
        path="/onboarding"
        element={<Onboarding />}
      />

      <Route
        path="/no-access"
        element={<NoAccess />}
      />

      <Route path="/privacy" element={<AppPrivacy />} />

      <Route path="/account-deletion" element={<AccountDeletion />} />

      <Route
        path="/privacy/quick-prep"
        element={<QuickPrepPrivacy />}
      />

      <Route
        path="/platform/login"
        element={
          <Navigate
            to="/login"
            replace
          />
        }
      />

      {/* =========================================================
          GUEST ROUTES
      ========================================================= */}

      <Route element={<GuestRoute />}>
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* استعادة كلمة المرور — للضيوف فقط، فالمستخدم المسجّل
            يغيّر كلمته من ملفه الشخصي */}
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />
      </Route>

      {/* =========================================================
          AUTHENTICATED ROUTES
      ========================================================= */}

      <Route
        element={
          <AuthenticatedRoute
            loginPath="/login"
          />
        }
      >
        {/* Owner-only school deletion request; no automatic deletion. */}
        <Route element={<RoleRoute allowedRoles={[ROLES.OWNER]} />}>
          <Route path="/school/delete-request" element={<SchoolDeleteRequest />} />
        </Route>

        {/* =====================================================
            PLATFORM ADMIN
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.SUPER_ADMIN,
              ]}
            />
          }
        >
          <Route
            path="/platform"
            element={<PlatformLayout />}
          >
            <Route
              index
              element={
                <Navigate
                  to="dashboard"
                  replace
                />
              }
            />

            <Route
              path="dashboard"
              element={<PlatformDashboard />}
            />

            <Route
              path="schools"
              element={<PlatformSchools />}
            />

            <Route
              path="schools/:schoolId"
              element={<PlatformSchoolDetails />}
            />
          </Route>
        </Route>

        {/* =====================================================
            OWNER / SUPERVISOR — MANAGER ADMIN
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.OWNER,
                ROLES.SUPERVISOR,
                ROLES.SUPER_ADMIN,
              ]}
            />
          }
        >
          <Route
            path="/school/managers"
            element={<SchoolManagersList />}
          />
          {/* Service staff are managed by the same people as managers, on a
              screen of their own so they never appear in the managers list. */}
          <Route
            path="/school/staff-members"
            element={<StaffMembers />}
          />
        </Route>

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.OWNER,
                ROLES.SUPERVISOR,
              ]}
            />
          }
        >
          <Route
            path="/school/managers/add"
            element={<SchoolManagerAdd />}
          />

          <Route
            path="/school/permissions"
            element={<SchoolPermissions />}
          />
        </Route>

        {/* =====================================================
            CURRICULUM ADMINISTRATION
            OWNER / MANAGER ONLY
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.OWNER,
                ROLES.MANAGER,
              ]}
            />
          }
        >
          <Route
            path="/school/curriculum"
            element={<CurriculumManagement />}
          />
        </Route>

        {/* =====================================================
            SCHOOL ADMINISTRATION
            OWNER / MANAGER / SUPERVISOR
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={
                SCHOOL_ADMIN_ROLES
              }
            />
          }
        >
          <Route path="/school/announcements" element={<RequirePermission module="announcements" operation="read"><AnnouncementsManagement /></RequirePermission>} />
          <Route
            path="/school/dashboard"
            element={<SchoolDashboard />}
          />

          <Route
            path="/subject-offerings"
            element={<SubjectOfferings />}
          />

          <Route
            path="/school/teacher-constraints"
            element={<TeacherConstraints />}
          />

          <Route
            path="/school/absence-excuses"
            element={
              <RequirePermission module="attendance" operation="read">
                <AbsenceExcuses />
              </RequirePermission>
            }
          />

          <Route
            path="/school/late-reasons"
            element={
              <RequirePermission module="teacherAttendance" operation="read">
                <LateReasons />
              </RequirePermission>
            }
          />
          <Route
            path="/school/early-leaves"
            element={
              <RequirePermission module="attendance" operation="update">
                <EarlyLeaves />
              </RequirePermission>
            }
          />

          <Route
            path="/school/teacher-absence-excuses"
            element={
              <RequirePermission module="teacherAttendance" operation="read">
                <TeacherAbsenceExcuses />
              </RequirePermission>
            }
          />

          <Route
            path="/school/class-round"
            element={<ClassRound />}
          />

          <Route
            path="/school/lesson-observations"
            element={<LessonObservations />}
          />

          <Route
            path="/school/terms"
            element={<Terms />}
          />

          <Route
            path="/school/settings"
            element={<SchoolSettings />}
          />

          <Route
            path="/school/teacher-attendance"
            element={<TeacherAttendanceAdmin />}
          />

          <Route
            path="/school/daily-tracking"
            element={
              <RequirePermission module="dailyTracking" operation="read">
                <DailyTrackingReport />
              </RequirePermission>
            }
          />

          <Route
            path="/school/remote-learning"
            element={<RemoteLearningRoutes />}
          />
          <Route path="/school/platform-stats" element={<RemoteLearningRoutes allowPreparation />} />

          <Route
            path="/school/staff-attendance"
            element={
              <RequirePermission module="staffAttendance" operation="read">
                <StaffAttendanceAdmin />
              </RequirePermission>
            }
          />

          <Route
            path="/school/staff-late-reasons"
            element={
              <RequirePermission module="staffAttendance" operation="read">
                <StaffLateReasons />
              </RequirePermission>
            }
          />

          <Route
            path="/school/staff-leave-requests"
            element={
              <RequirePermission module="staffAttendance" operation="read">
                <StaffLeaveRequests />
              </RequirePermission>
            }
          />

          <Route
            path="/school/staff-absence-excuses"
            element={
              <RequirePermission module="staffAttendance" operation="read">
                <StaffAbsenceExcuses />
              </RequirePermission>
            }
          />

          <Route
            path="/school/duty"
            element={<CoverageBoard />}
          />

          <Route
            path="/school/leave-requests"
            element={<LeaveRequests />}
          />

          <Route
            path="/school/cover-report"
            element={<CoverReport />}
          />
        </Route>


        {/* =====================================================
            SUPERVISOR / MANAGER — PERSONAL COVER PERIODS
        ===================================================== */}
        <Route
          element={
            <RoleRoute
              allowedRoles={[ROLES.SUPERVISOR, ROLES.MANAGER]}
            />
          }
        >
          <Route path="/school/my-cover" element={<MyCover />} />
          <Route path="/school/cover-register" element={<TeacherAttendance />} />
        </Route>

        {/* =====================================================
            MANAGER / SUPERVISOR / SERVICE STAFF — PERSONAL STAFF ATTENDANCE
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.MANAGER,
                ROLES.SUPERVISOR,
                ROLES.STAFF,
              ]}
            />
          }
        >
          <Route
            path="/staff-attendance"
            element={<StaffAttendance />}
          />
          <Route
            path="/staff-leave-requests"
            element={<StaffLeaveRequests personal />}
          />
          <Route
            path="/staff-absence-excuses"
            element={<MyStaffAbsenceExcuses />}
          />
        </Route>

        {/* =====================================================
            TEACHER ROUTES
        ===================================================== */}

        <Route
          element={
            <RoleRoute
              allowedRoles={[
                ROLES.TEACHER,
              ]}
            />
          }
        >
          <Route
            path="/teacher"
            element={
              <Navigate
                to="/teacher/dashboard"
                replace
              />
            }
          />

          <Route
            path="/teacher/dashboard"
            element={<TeacherDashboard />}
          />

          <Route
            path="/teacher/schedule"
            element={<TeacherSchedule />}
          />

          <Route
            path="/teacher/classes"
            element={<TeacherClasses />}
          />

          {/* Compatibility for earlier teacher sidebar links. */}
          <Route path="/teacher/students" element={<Navigate to="/teacher/classes" replace />} />
          <Route path="/teacher/lectures" element={<Navigate to="/teacher/schedule" replace />} />

          <Route
            path="/teacher/observations"
            element={<MyObservations />}
          />

          <Route
            path="/teacher/attendance"
            element={<TeacherAttendance />}
          />

          <Route
            path="/teacher/daily-tracking"
            element={<DailyTrackingReport />}
          />

          <Route
            path="/teacher/duty"
            element={<TeacherDuty />}
          />

          <Route
            path="/teacher/check-in"
            element={<TeacherCheckIn />}
          />

          <Route
            path="/teacher/absence-excuses"
            element={<MyTeacherAbsenceExcuses />}
          />

          {/* =========================
              Exams
          ========================= */}

          <Route
            path="/teacher/exams"
            element={<TeacherExams />}
          />

          <Route
            path="/teacher/exams/add"
            element={<TeacherExamAdd />}
          />

          <Route
            path="/teacher/exams/edit/:id"
            element={<TeacherExamAdd />}
          />

          <Route
            path="/teacher/grading/exams"
            element={<TeacherExamGrading />}
          />

          {/* =========================
              Projects
          ========================= */}

          <Route
            path="/teacher/projects"
            element={<TeacherProjects />}
          />

          <Route
            path="/teacher/grading/projects"
            element={<TeacherProjectGrading />}
          />

          <Route
            path="/teacher/homework-submissions"
            element={<TeacherHomeworkSubmissions />}
          />
          <Route
            path="/teacher/homework-submissions/:resourceId"
            element={<TeacherHomeworkSubmissions />}
          />

          {/* =========================
              Preparations
          ========================= */}

          <Route
            path="/teacher/preparations"
            element={<TeacherPreparations />}
          />

          <Route
            path="/teacher/preparations/add"
            element={<PreparationAdd />}
          />

          <Route
            path="/teacher/preparation/add"
            element={<PreparationAdd />}
          />

          <Route
            path="/teacher/preparations/edit/:id"
            element={<PreparationEdit />}
          />

          <Route
            path="/teacher/preparations/:id"
            element={<PreparationProfile />}
          />

          {/* =========================
              Library / Profile
          ========================= */}

          <Route
            path="/teacher/library"
            element={<TeacherLibrary />}
          />

          <Route
            path="/teacher/profile"
            element={<TeacherProfile />}
          />
        </Route>

        {/* =====================================================
            APPLICATION ROUTES

            Student routes موجودة هنا عن طريق appRoutes
        ===================================================== */}

        {appRoutes}

      </Route>

      {/* =========================================================
          UNKNOWN ROUTES
      ========================================================= */}

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;
