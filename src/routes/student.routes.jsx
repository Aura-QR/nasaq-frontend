import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";

// =========================
// Student Pages
// =========================
const StudentDashboardPage = lazy(() => import("@/pages/Student/StudentDashboardPage"));
const MyClass = lazy(() => import("@/pages/Student/MyClass"));
const MySubjects = lazy(() => import("@/pages/Student/MySubjects"));
const MySchedule = lazy(() => import("@/pages/Student/MySchedule"));
const MyExams = lazy(() => import("@/pages/Student/MyExams"));
const MyProjects = lazy(() => import("@/pages/Student/MyProjects"));
const MyAssignments = lazy(() => import("@/pages/Student/MyAssignments"));
const Library = lazy(() => import("@/pages/Student/Library"));
const Attendance = lazy(() => import("@/pages/Student/Attendance"));
const SubjectGrades = lazy(() => import("@/pages/Student/SubjectGrades"));
const PreparationView = lazy(() => import("@/pages/Student/PreparationView"));
const MyResidency = lazy(() => import("@/pages/Student/MyResidency"));

// =========================
// Quiz Pages
// =========================
const StartPage = lazy(() => import("@/pages/Student/Quiz/StartPage"));
const ActiveQuizPage = lazy(() => import("@/pages/Student/Quiz/ActiveQuizPage"));
const GradePage = lazy(() => import("@/pages/Student/Quiz/GradePage"));
const ReviewPage = lazy(() => import("@/pages/Student/Quiz/ReviewPage"));

// =========================
// Submission
// =========================
const SubmissionPage = lazy(() => import("@/pages/Student/SubmissionPage"));

// =========================
// Financial Pages
// =========================
const StudentFinancialMyRecord = lazy(() => import("@/pages/Student/Financials/MyRecord"));
const StudentFinancialMySummary = lazy(() => import("@/pages/Student/Financials/MySummary"));
const StudentFinancialMyBus = lazy(() => import("@/pages/Student/Financials/MyBus"));
const StudentFinancialMyTrips = lazy(() => import("@/pages/Student/Financials/MyTrips"));

// =========================
// Layout & Guards
// =========================
const StudentLayout = lazy(() => import("@/layouts/StudentLayout/StudentLayout"));
import RoleRoute from "@/shared/guards/RoleRoute";
import { ROLES } from "@/shared/auth/roles";

export const studentRoutes = (
  <>
    {/* =========================================================
        STUDENT ONLY
    ========================================================= */}
    <Route
      element={
        <RoleRoute
          allowedRoles={[ROLES.STUDENT]}
        />
      }
    >
      {/* =========================================================
          Redirect aliases
          لو أي جزء قديم في المشروع بيوجه للمسارات دي
          هيروح للداشبورد الجديدة
      ========================================================= */}

      <Route
        path="/student"
        element={
          <Navigate
            to="/student-dashboard"
            replace
          />
        }
      />

      <Route
        path="/student/dashboard"
        element={
          <Navigate
            to="/student-dashboard"
            replace
          />
        }
      />

      {/* =========================================================
          STUDENT LAYOUT
      ========================================================= */}
      <Route element={<StudentLayout />}>

        {/* =========================
            Dashboard
        ========================= */}
        <Route
          index
          path="/student-dashboard"
          element={<StudentDashboardPage />}
        />

        {/* =========================
            My Class
        ========================= */}
        <Route
          path="/student-dashboard/my-class"
          element={<MyClass />}
        />

        {/* =========================
            Subjects
        ========================= */}
        <Route
          path="/student-dashboard/subjects"
          element={<MySubjects />}
        />

        <Route
          path="/student-dashboard/subjects/:id"
          element={<SubjectGrades />}
        />

        {/* =========================
            Schedule
        ========================= */}
        <Route
          path="/student-dashboard/schedule"
          element={<MySchedule />}
        />

        {/* =========================
            Exams
        ========================= */}
        <Route
          path="/student-dashboard/exams"
          element={<MyExams />}
        />

        <Route
          path="/student-dashboard/exams/:examId/quiz"
          element={<StartPage />}
        />

        <Route
          path="/student-dashboard/exams/:examId/quiz/active"
          element={<ActiveQuizPage />}
        />

        <Route
          path="/student-dashboard/exams/:examId/quiz/grade"
          element={<GradePage />}
        />

        <Route
          path="/student-dashboard/exams/:examId/quiz/review"
          element={<ReviewPage />}
        />

        {/* =========================
            Projects
        ========================= */}
        <Route
          path="/student-dashboard/projects"
          element={<MyProjects />}
        />

        <Route
          path="/student-dashboard/projects/:projectId"
          element={<SubmissionPage />}
        />

        {/* =========================
            Assignments
        ========================= */}
        <Route
          path="/student-dashboard/assignments"
          element={<MyAssignments />}
        />

        <Route
          path="/student-dashboard/assignments/:examId/quiz"
          element={<StartPage />}
        />

        <Route
          path="/student-dashboard/assignments/:examId/quiz/active"
          element={<ActiveQuizPage />}
        />

        <Route
          path="/student-dashboard/assignments/:examId/quiz/grade"
          element={<GradePage />}
        />

        <Route
          path="/student-dashboard/assignments/:examId/quiz/review"
          element={<ReviewPage />}
        />

        {/* =========================
            Lesson preparation view
            The preparation ID is supplied by an authorized flow.
        ========================= */}
        <Route
          path="/student-dashboard/preparations/:id"
          element={<PreparationView />}
        />

        {/* =========================
            Library
        ========================= */}
        <Route
          path="/student-dashboard/library"
          element={<Library />}
        />

        {/* =========================
            Attendance
        ========================= */}
        <Route
          path="/student-dashboard/attendance"
          element={<Attendance />}
        />

        <Route
          path="/student-dashboard/residency"
          element={<MyResidency />}
        />

        {/* =========================
            Financials
        ========================= */}
        <Route
          path="/student-dashboard/financials/my-record"
          element={<StudentFinancialMyRecord />}
        />

        <Route
          path="/student-dashboard/financials/my-summary"
          element={<StudentFinancialMySummary />}
        />

        <Route
          path="/student-dashboard/financials/my-bus"
          element={<StudentFinancialMyBus />}
        />

        <Route
          path="/student-dashboard/financials/my-trips"
          element={<StudentFinancialMyTrips />}
        />

      </Route>
    </Route>
  </>
);