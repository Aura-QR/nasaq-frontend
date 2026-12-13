import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthUser } from "react-auth-kit";

import {
  hasUsablePermissions,
  matchModulePermission,
} from "@/shared/auth/permissions";
import { normalizeRole } from "@/shared/auth/roles";
import {
  getStoredPermissions,
  getStoredRole,
} from "@/shared/auth/session";
import { teacherPreparationRedirect } from "@/shared/navigation/preparationRoutes";

const SCHOOL_ADMIN_ROLES = ["OWNER", "SUPERVISOR", "MANAGER"];

const ROLE_BLOCKED_MODULES = {
  SUPERVISOR: ["managers"],
  MANAGER: ["managers"],
};

const inferOperationFromPath = (pathname) => {
  const path = String(pathname || "").toLowerCase();
  if (/\/(add|create|new)(\/|$)/.test(path)) return "create";
  if (/\/(edit|update)(\/|$)/.test(path)) return "update";
  return "read";
};

const ModuleAccessRoute = ({ module, redirectTo = "/no-access" }) => {
  const getAuthUser = useAuthUser();
  const location = useLocation();
  const authState = getAuthUser?.() || {};
  const user = authState?.user || authState;

  const role = normalizeRole(
    user?.role || authState?.role || getStoredRole()
  );

  // Old extension/bookmark links should reach the teacher portal, while school
  // administration remains protected by the existing role and permission checks.
  const teacherTarget =
    role === "TEACHER" && module === "preparation"
      ? teacherPreparationRedirect(location.pathname)
      : null;
  if (teacherTarget) {
    return (
      <Navigate
        to={{
          pathname: teacherTarget,
          search: location.search,
          hash: location.hash,
        }}
        replace
      />
    );
  }

  if (!SCHOOL_ADMIN_ROLES.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  const blockedModules = ROLE_BLOCKED_MODULES[role] || [];
  if (blockedModules.includes(module)) {
    return <Navigate to={redirectTo} replace />;
  }

  if (role === "OWNER" || role === "SUPERVISOR") {
    return <Outlet />;
  }

  const authPermissions =
    authState?.permissions || authState?.user?.permissions;
  const storedPermissions = getStoredPermissions();
  const permissions = hasUsablePermissions(authPermissions)
    ? authPermissions
    : storedPermissions;

  const operation = inferOperationFromPath(location.pathname);

  const allowed = matchModulePermission(permissions, module, operation, {
    allowManage: true,
    allowLegacyManage: true,
    allowNestedSchoolObject: true,
  });

  if (!allowed) {
    if (import.meta.env.DEV) {
      console.warn("[ModuleAccessRoute] Access denied", {
        path: location.pathname,
        role,
        module,
        operation,
        permissions,
      });
    }

    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};

export default ModuleAccessRoute;
