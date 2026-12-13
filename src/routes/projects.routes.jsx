import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

// Grades Criteria Components
const Projects_List = lazy(() => import("@/pages/School/Projects/List"));
const Projects_Profile = lazy(() => import("@/pages/School/Projects/Profile"));
const Projects_Add = lazy(() => import("@/pages/School/Projects/Add"));
const Projects_Edit = lazy(() => import("@/pages/School/Projects/Edit"));
import RequirePermission from "@/components/RequirePermission";

export const projectsRoutes = (
  <>
    <Route path="/school/projects" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="projects" operation="read">
          <Projects_List />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/projects/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="projects" operation="read">
          <Projects_Profile />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/projects/edit/:id" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="projects" operation="edit">
          <Projects_Edit />
        </RequirePermission>
      </RequireAuth>
    } />

    <Route path="/school/projects/add" element={
      <RequireAuth loginPath="/">
        <RequirePermission module="projects" operation="add">
          <Projects_Add />
        </RequirePermission>
      </RequireAuth>
    } />
  </>
);
