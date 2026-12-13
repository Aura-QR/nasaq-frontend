import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";

import RoleRoute from "@/shared/guards/RoleRoute";
import { ROLES } from "@/shared/auth/roles";

const TeacherDashboard = lazy(() => import("@/pages/TeacherDashboard/TeacherDashboard"));
const TeacherSchedule = lazy(() => import("@/pages/TeacherSchedule/TeacherSchedule"));
const TeacherClasses = lazy(() => import("@/pages/TeacherClasses/TeacherClasses"));
const MyObservations = lazy(() => import("@/pages/MyObservations/MyObservations"));
const TeacherAttendance = lazy(() => import("@/pages/TeacherAttendance/TeacherAttendance"));
const DailyTrackingReport = lazy(() => import("@/pages/DailyTrackingReport/DailyTrackingReport"));
const TeacherDuty = lazy(() => import("@/pages/TeacherDuty/TeacherDuty"));
const TeacherCheckIn = lazy(() => import("@/pages/TeacherCheckIn/TeacherCheckIn"));
const MyTeacherAbsenceExcuses = lazy(() => import("@/pages/TeacherAbsenceExcuses/MyTeacherAbsenceExcuses"));
const TeacherExams = lazy(() => import("@/pages/TeacherExams/TeacherExams"));
const TeacherExamAdd = lazy(() => import("@/pages/TeacherExamAdd/TeacherExamAdd"));
const TeacherExamGrading = lazy(() => import("@/pages/TeacherExamGrading/TeacherExamGrading"));
const TeacherProjects = lazy(() => import("@/pages/TeacherProjects/TeacherProjects"));
const TeacherProjectGrading = lazy(() => import("@/pages/TeacherProjectGrading/TeacherProjectGrading"));
const TeacherHomeworkSubmissions = lazy(() => import("@/pages/TeacherHomework/TeacherHomeworkSubmissions"));
const TeacherPreparations = lazy(() => import("@/pages/TeacherPreparations/TeacherPreparations"));
const PreparationAdd = lazy(() => import("@/pages/School/Preparation/Add"));
const PreparationEdit = lazy(() => import("@/pages/School/Preparation/Edit"));
const PreparationProfile = lazy(() => import("@/pages/School/Preparation/Profile"));
const TeacherLibrary = lazy(() => import("@/pages/TeacherLibrary/TeacherLibrary"));
const TeacherProfile = lazy(() => import("@/pages/TeacherProfile/TeacherProfile"));

export const TEACHER_ROUTES = [
  { path: "/teacher", redirectTo: "/teacher/dashboard" },
  { path: "/teacher/dashboard", Component: TeacherDashboard },
  { path: "/teacher/schedule", Component: TeacherSchedule },
  { path: "/teacher/classes", Component: TeacherClasses },
  // Compatibility for earlier teacher sidebar links.
  { path: "/teacher/students", redirectTo: "/teacher/classes" },
  { path: "/teacher/lectures", redirectTo: "/teacher/schedule" },
  { path: "/teacher/observations", Component: MyObservations },
  { path: "/teacher/attendance", Component: TeacherAttendance },
  { path: "/teacher/daily-tracking", Component: DailyTrackingReport },
  { path: "/teacher/duty", Component: TeacherDuty },
  { path: "/teacher/check-in", Component: TeacherCheckIn },
  { path: "/teacher/absence-excuses", Component: MyTeacherAbsenceExcuses },

  // Exams
  { path: "/teacher/exams", Component: TeacherExams },
  { path: "/teacher/exams/add", Component: TeacherExamAdd },
  { path: "/teacher/exams/edit/:id", Component: TeacherExamAdd },
  { path: "/teacher/grading/exams", Component: TeacherExamGrading },

  // Projects & Homework
  { path: "/teacher/projects", Component: TeacherProjects },
  { path: "/teacher/grading/projects", Component: TeacherProjectGrading },
  { path: "/teacher/homework-submissions", Component: TeacherHomeworkSubmissions },
  { path: "/teacher/homework-submissions/:resourceId", Component: TeacherHomeworkSubmissions },

  // Preparations
  { path: "/teacher/preparations", Component: TeacherPreparations },
  { path: "/teacher/preparations/add", Component: PreparationAdd },
  { path: "/teacher/preparation/add", Component: PreparationAdd },
  { path: "/teacher/preparations/edit/:id", Component: PreparationEdit },
  { path: "/teacher/preparations/:id", Component: PreparationProfile },

  // Library / Profile
  { path: "/teacher/library", Component: TeacherLibrary },
  { path: "/teacher/profile", Component: TeacherProfile },
];

export const teacherRoutes = (
  <Route element={<RoleRoute allowedRoles={[ROLES.TEACHER]} />}>
    {TEACHER_ROUTES.map(({ path, redirectTo, Component }) => (
      <Route
        key={path}
        path={path}
        element={
          redirectTo ? (
            <Navigate to={redirectTo} replace />
          ) : (
            <Component />
          )
        }
      />
    ))}
  </Route>
);
