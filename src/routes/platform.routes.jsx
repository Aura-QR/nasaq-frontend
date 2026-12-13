import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";

import RoleRoute from "@/shared/guards/RoleRoute";
import { ROLES } from "@/shared/auth/roles";

const PlatformLayout = lazy(() => import("@/layouts/PlatformLayout/PlatformLayout"));
const PlatformDashboard = lazy(() => import("@/pages/PlatformDashboard/PlatformDashboard"));
const PlatformSchools = lazy(() => import("@/pages/PlatformSchools/PlatformSchools"));
const PlatformSchoolDetails = lazy(() => import("@/pages/PlatformSchoolDetails/PlatformSchoolDetails"));

export const PLATFORM_ROUTES = [
  { index: true, redirectTo: "dashboard" },
  { path: "dashboard", Component: PlatformDashboard },
  { path: "schools", Component: PlatformSchools },
  { path: "schools/:schoolId", Component: PlatformSchoolDetails },
];

export const platformRoutes = (
  <Route element={<RoleRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
    <Route path="/platform" element={<PlatformLayout />}>
      {PLATFORM_ROUTES.map(({ index, path, redirectTo, Component }) => (
        <Route
          key={index ? "index" : path}
          index={index}
          path={path}
          element={
            redirectTo ? (
              <Navigate to={redirectTo} replace />
            ) : (
              <Component />
            )
          }
        />
      ))}
    </Route>
  </Route>
);
