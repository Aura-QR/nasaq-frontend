import { useAuthUser } from "react-auth-kit";
import { evaluateUserPermissions } from "@/shared/auth/permissions";
import {
  getStoredPermissionsRaw,
  getStoredRole,
  getStoredUser,
} from "@/shared/auth/session";

const getAuthenticatedUser = (authState) => {
  const candidates = [
    authState?.user,
    authState?.admin,
    authState?.data?.user,
    authState?.data?.admin,
    authState?.data?.data?.user,
    authState?.data?.data?.admin,
    authState,
  ];

  return (
    candidates.find(
      (candidate) =>
        candidate &&
        typeof candidate === "object" &&
        !Array.isArray(candidate) &&
        (candidate.role || candidate.email || candidate._id || candidate.id)
    ) || {}
  );
};

const usePermissions = (module, operation) => {
  const getAuthUser = useAuthUser();
  const authState = getAuthUser?.() || {};
  const authUser = getAuthenticatedUser(authState);
  const storedUser = getStoredUser() || {};

  const role =
    authUser?.role ||
    authState?.role ||
    storedUser?.role ||
    storedUser?.user?.role ||
    getStoredRole();

  return evaluateUserPermissions({
    role,
    authPermissions: authState?.permissions ?? authUser?.permissions,
    storedPermissions: getStoredPermissionsRaw(),
    module,
    operation,
  });
};

export default usePermissions;
