import { lazy } from "react";
import { RequireAuth } from "react-auth-kit";
const GradeRegister = lazy(() => import("@/pages/GradeRegister/GradeRegister"));
const ClassRecord = lazy(() => import("@/pages/ClassRecord/ClassRecord"));
import {
  Route,
} from "react-router-dom";

import {
  academicYearsRoutes,
} from "./academicYears.routes";

import {
  stagesRoutes,
} from "./stages.routes";

import {
  gradeLevelsRoutes,
} from "./gradeLevels.routes";

import {
  studentsRoutes,
} from "./students.routes";

import {
  teachersRoutes,
} from "./teachers.routes";

import {
  subjectsRoutes,
} from "./subjects.routes";

import {
  classesRoutes,
} from "./classes.routes";

import {
  lecturesRoutes,
} from "./lectures.routes";

import {
  attendanceRoutes,
} from "./attendance.routes";

import {
  libraryRoutes,
} from "./library.routes";

import {
  gradesCriteriaRoutes,
} from "./gradesCriteria.routes";

import {
  examsRoutes,
} from "./exams.routes";

import {
  projectsRoutes,
} from "./projects.routes";

import {
  preparationRoutes,
} from "./preparation.routes";

import {
  studentRoutes,
} from "./student.routes";

import {
  financialsRoutes,
} from "./financials.routes";

import {
  expensesRoutes,
} from "./expenses.routes";

import ModuleAccessRoute from "@/shared/guards/ModuleAccessRoute";

const protectModule = (
  module,
  routes
) => (
  <Route
    element={
      <ModuleAccessRoute
        module={module}
      />
    }
  >
    {routes}
  </Route>
);

export const appRoutes = (
  <>
    <Route path="/grade-register" element={<RequireAuth loginPath="/"><GradeRegister /></RequireAuth>} />
    <Route path="/teacher/grade-register" element={<RequireAuth loginPath="/"><GradeRegister /></RequireAuth>} />
    <Route path="/school/grade-register" element={<RequireAuth loginPath="/"><GradeRegister /></RequireAuth>} />
    <Route path="/school/class-record" element={<RequireAuth loginPath="/"><ClassRecord /></RequireAuth>} />
    <Route path="/teacher/class-record" element={<RequireAuth loginPath="/"><ClassRecord /></RequireAuth>} />
    {academicYearsRoutes}

    {protectModule(
      "classes",
      stagesRoutes
    )}

    {protectModule(
      "classes",
      gradeLevelsRoutes
    )}

    {protectModule(
      "students",
      studentsRoutes
    )}

    {protectModule(
      "teachers",
      teachersRoutes
    )}

    {protectModule(
      "subjects",
      subjectsRoutes
    )}

    {protectModule(
      "classes",
      classesRoutes
    )}

    {protectModule(
      "lectures",
      lecturesRoutes
    )}

    {protectModule(
      "attendance",
      attendanceRoutes
    )}

    {protectModule(
      "library",
      libraryRoutes
    )}

    {protectModule(
      "gradesCriteria",
      gradesCriteriaRoutes
    )}

    {protectModule(
      "exams",
      examsRoutes
    )}

    {protectModule(
      "projects",
      projectsRoutes
    )}

    {protectModule(
      "preparation",
      preparationRoutes
    )}

    {protectModule(
      "financial",
      financialsRoutes
    )}

    {protectModule(
      "expenses",
      expensesRoutes
    )}

    {studentRoutes}
  </>
);
