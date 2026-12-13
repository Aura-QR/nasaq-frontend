import { lazy } from "react";
import {
  Route,
} from "react-router-dom";

const AcademicYearsList = lazy(() => import("@/pages/AcademicYears/List"));
const AcademicYearAdd = lazy(() => import("@/pages/AcademicYears/Add"));
const AcademicYearDetails = lazy(() => import("@/pages/AcademicYears/Details"));
const AcademicYearPromotion = lazy(() => import("@/pages/AcademicYears/Promotion"));

import RoleRoute from "@/shared/guards/RoleRoute";

import {
  ROLES,
} from "@/shared/auth/roles";

export const academicYearsRoutes = (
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
      path="/school/academic-years"
      element={
        <AcademicYearsList />
      }
    />

    <Route
      path="/school/academic-years/add"
      element={
        <AcademicYearAdd />
      }
    />

    <Route
      path="/school/student-promotion"
      element={
        <AcademicYearPromotion />
      }
    />

    <Route
      path="/school/academic-years/:id"
      element={
        <AcademicYearDetails />
      }
    />
  </Route>
);
