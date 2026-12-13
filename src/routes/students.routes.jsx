import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";
import RequirePermission from "@/components/RequirePermission";

// Students Components
const Students_List = lazy(() => import("../pages/Users/Students/List"));
const Students_Profile = lazy(() => import("../pages/Users/Students/Profile"));
const Students_Add = lazy(() => import("../pages/Users/Students/Add"));
const Students_Edit = lazy(() => import("../pages/Users/Students/Edit"));
const StudentStatistics = lazy(() => import("../pages/StudentStatistics/StudentStatistics"));
const ResidencyReview = lazy(() => import("../pages/ResidencyReview/ResidencyReview"));

export const studentsRoutes = (
  <>
    <Route path="/users/students" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="read">
          <Students_List />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/users/students/statistics" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="read">
          <StudentStatistics />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/users/students/residency-documents" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="read">
          <ResidencyReview />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/users/students/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="read">
          <Students_Profile />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/users/students/edit/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="edit">
          <Students_Edit />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/users/students/add" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="students" operation="add">
          <Students_Add />
        </RequirePermission>
      </RequireAuth>
    } />
  </>
);
