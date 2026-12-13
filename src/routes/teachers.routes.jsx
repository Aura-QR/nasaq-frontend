import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Teachers Components
const Teachers_List = lazy(() => import("../pages/Users/Teachers/List"));
const Teachers_Profile = lazy(() => import("../pages/Users/Teachers/Profile"));
const Teachers_Add = lazy(() => import("../pages/Users/Teachers/Add"));
const Teachers_Edit = lazy(() => import("../pages/Users/Teachers/Edit"));
const Teachers_Schedule = lazy(() => import("../pages/Users/Teachers/Schedule"));
const Teachers_Assignments = lazy(() => import("../pages/Users/Teachers/Assignments"));

import RequirePermission from "@/components/RequirePermission";

export const teachersRoutes = (
  <>
    <Route
      path="/users/teachers"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="teachers" operation="read">
            <Teachers_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/users/teachers/assignments"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="teachers" operation="edit">
            <Teachers_Assignments />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/users/teachers/:id"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="teachers" operation="read">
            <Teachers_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/users/teachers/edit/:id"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="teachers" operation="edit">
            <Teachers_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/users/teachers/add"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="teachers" operation="add">
            <Teachers_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/users/teachers/:id/schedule"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="lectures" operation="read">
            <Teachers_Schedule />
          </RequirePermission>
        </RequireAuth>
      }
    />
  </>
);
