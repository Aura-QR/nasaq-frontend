import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Grades Criteria Components
const GradesCriteria_List = lazy(() => import("../pages/School/GradesCriteria/List"));
const GradesCriteria_Profile = lazy(() => import("../pages/School/GradesCriteria/Profile"));
const GradesCriteria_Add = lazy(() => import("../pages/School/GradesCriteria/Add"));
const GradesCriteria_Edit = lazy(() => import("../pages/School/GradesCriteria/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const gradesCriteriaRoutes = (
  <>
    <Route path="/school/gradesCriteria" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="gradesCriteria" operation="read">
          <GradesCriteria_List />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/gradesCriteria/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="gradesCriteria" operation="read">
          <GradesCriteria_Profile />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/gradesCriteria/edit/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="gradesCriteria" operation="edit">
          <GradesCriteria_Edit />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/gradesCriteria/add" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="gradesCriteria" operation="add">
          <GradesCriteria_Add />
        </RequirePermission>
      </RequireAuth>
    } />
  </>
);
