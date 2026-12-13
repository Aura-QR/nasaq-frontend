import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Grades Criteria Components
const Preparation_List = lazy(() => import("@/pages/School/Preparation/List"));
const Preparation_Profile = lazy(() => import("@/pages/School/Preparation/Profile"));
const Preparation_Add = lazy(() => import("@/pages/School/Preparation/Add"));
const Preparation_Edit = lazy(() => import("@/pages/School/Preparation/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const preparationRoutes = (
  <>
    <Route path="/school/preparation" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="preparation" operation="read">
          <Preparation_List />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/preparation/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="preparation" operation="read">
          <Preparation_Profile />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/preparation/edit/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="preparation" operation="edit">
          <Preparation_Edit />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/preparation/add" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="preparation" operation="add">
          <Preparation_Add />
        </RequirePermission>
      </RequireAuth>
    } />
  </>
);
