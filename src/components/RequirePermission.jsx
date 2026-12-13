import { Navigate, useLocation } from "react-router-dom";

import usePermissions from "@/utils/hooks/usePermissions";
import {
  matchModulePermission,
  normalizeOperation,
} from "@/shared/auth/permissions";
import { getStoredPermissions } from "@/shared/auth/session";

const RequirePermission = ({ module, operation, children }) => {
  const location = useLocation();
  const allowedByHook = usePermissions(module, operation);

  /*
   * Fallback against stale react-auth-kit state: check stored flat permissions
   * using the single shared matcher (exact operation key + wildcards only,
   * preserving existing behaviour).
   */
  const storedPermissions = getStoredPermissions();
  const allowedByStoredPermissions = matchModulePermission(
    storedPermissions,
    module,
    operation,
    { allowManage: false }
  );

  const allowed = Boolean(allowedByHook || allowedByStoredPermissions);

  if (!allowed) {
    const normalizedOperation = normalizeOperation(operation);
    const expectedPermission =
      module && operation ? `school.${module}.${normalizedOperation}` : null;

    if (import.meta.env.DEV) {
      console.warn("[RequirePermission] Access denied", {
        path: location.pathname,
        module,
        operation,
        expectedPermission,
        allowedByHook,
        allowedByStoredPermissions,
        storedPermissions,
      });
    }

    return (
      <Navigate
        to="/no-access"
        replace
        state={{
          from: location.pathname,
          module,
          operation,
          expectedPermission,
        }}
      />
    );
  }

  return children;
};

export default RequirePermission;
