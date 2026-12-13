import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Grades Criteria Components
const Exams_List = lazy(() => import("@/pages/School/Exams/List"));
const Exams_Profile = lazy(() => import("@/pages/School/Exams/Profile"));
const Exams_Add = lazy(() => import("@/pages/School/Exams/Add"));
const Exams_Edit = lazy(() => import("@/pages/School/Exams/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const examsRoutes = (
  <>
    <Route path="/school/exams" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="exams" operation="read">
          <Exams_List />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/exams/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="exams" operation="read">
          <Exams_Profile />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/exams/edit/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="exams" operation="edit">
          <Exams_Edit />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/exams/add" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="exams" operation="add">
          <Exams_Add />
        </RequirePermission>
      </RequireAuth>
    } />
  </>
);
