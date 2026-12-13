import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";

const Classes_List = lazy(() => import("../pages/School/Classes/List"));
const Classes_Add = lazy(() => import("../pages/School/Classes/Add"));
const Classes_Edit = lazy(() => import("../pages/School/Classes/Edit"));
const Classes_Profile = lazy(() => import("../pages/School/Classes/Profile"));
const Classes_Schedule = lazy(() => import("../pages/School/Classes/Schedule"));
import RequirePermission from "@/components/RequirePermission";

export const classesRoutes = (
  <>
    <Route path="/school/classes" element={<RequireAuth loginPath="/"><RequirePermission module="classes" operation="read"><Classes_List /></RequirePermission></RequireAuth>} />
    <Route path="/school/classes/add" element={<RequireAuth loginPath="/"><RequirePermission module="classes" operation="add"><Classes_Add /></RequirePermission></RequireAuth>} />
    <Route path="/school/classes/edit/:id" element={<RequireAuth loginPath="/"><RequirePermission module="classes" operation="edit"><Classes_Edit /></RequirePermission></RequireAuth>} />
    <Route path="/school/classes/:id" element={<RequireAuth loginPath="/"><RequirePermission module="classes" operation="read"><Classes_Profile /></RequirePermission></RequireAuth>} />
    <Route path="/school/classes/:id/schedule" element={<RequireAuth loginPath="/"><RequirePermission module="classes" operation="read"><Classes_Schedule /></RequirePermission></RequireAuth>} />
  </>
);
