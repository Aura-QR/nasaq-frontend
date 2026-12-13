import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Subjects Components
const Subjects_List = lazy(() => import("../pages/School/Subjects/List"));
const Subjects_Add = lazy(() => import("../pages/School/Subjects/Add"));
const Subjects_Edit = lazy(() => import("../pages/School/Subjects/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const subjectsRoutes = (
  <>
    <Route
      path="/school/subjects"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="subjects" operation="read">
            <Subjects_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/school/subjects/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="subjects" operation="add">
            <Subjects_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/school/subjects/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="subjects" operation="edit">
            <Subjects_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />
  </>
);
