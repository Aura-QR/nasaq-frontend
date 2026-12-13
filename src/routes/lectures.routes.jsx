import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Lectures Components
const Lectures_List = lazy(() => import("../pages/School/Lectures/List"));
const Lectures_Add = lazy(() => import("../pages/School/Lectures/Add"));
const Lectures_Edit = lazy(() => import("../pages/School/Lectures/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const lecturesRoutes = (
  <>
    <Route
      path="/school/lectures"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="lectures" operation="read">
            <Lectures_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/school/lectures/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="lectures" operation="add">
            <Lectures_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/school/lectures/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission module="lectures" operation="edit">
            <Lectures_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />
  </>
);
