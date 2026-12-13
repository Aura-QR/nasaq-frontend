const normalizeRole = (role) => String(role || "").trim().toUpperCase();

export const OPERATION_MAP = {
  read: "read",
  add: "create",
  create: "create",
  edit: "update",
  update: "update",
  delete: "delete",
  manage: "manage",
  // Review uses the backend preparation update ability, kept separate from
  // content editing in the frontend.
  review: "update",
};

const LEGACY_OPERATION_MAP = {
  read: "read",
  create: "add",
  update: "edit",
  delete: "delete",
  manage: "manage",
};

const EXTENDED_OPERATION_ALIASES = {
  read: ["read", "view"],
  add: ["add", "create"],
  create: ["add", "create"],
  edit: ["edit", "update"],
  update: ["edit", "update"],
  delete: ["delete", "remove"],
};

export const EMPTY_MODULE_PERMISSIONS = {
  read: false,
  add: false,
  edit: false,
  delete: false,
};

const FULL_ACCESS_ROLES = new Set(["OWNER", "SUPERVISOR"]);
const PLATFORM_ONLY_ROLES = new Set(["SUPER_ADMIN"]);
const TEACHER_AUTHORED_MODULES = new Set(["exams", "projects", "preparation"]);
const NON_TEACHER_ADMIN_ROLES = new Set(["OWNER", "SUPERVISOR", "MANAGER"]);

export const normalizeOperation = (operation) =>
  OPERATION_MAP[operation] || operation;

const isReviewOperation = (operation) =>
  String(operation || "").trim().toLowerCase() === "review";

const canRoleReviewPreparation = (role, module) =>
  module === "preparation" &&
  !["TEACHER", "STUDENT", "SUPER_ADMIN"].includes(role);

const isTeacherAuthoredOperationBlocked = (role, module, operation) => {
  if (!NON_TEACHER_ADMIN_ROLES.has(role)) return false;
  if (!TEACHER_AUTHORED_MODULES.has(module)) return false;
  const normalizedOperation = normalizeOperation(operation);
  return normalizedOperation === "create" || normalizedOperation === "update";
};

const getFullPermissions = () => ({
  read: true,
  add: true,
  edit: true,
  delete: true,
});

export const normalizePermissions = (permissions) => {
  if (Array.isArray(permissions)) {
    return permissions
      .map((permission) => String(permission || "").trim())
      .filter(Boolean);
  }

  if (typeof permissions === "string" && permissions.trim()) {
    try {
      const parsed = JSON.parse(permissions);
      return normalizePermissions(parsed);
    } catch {
      return [permissions.trim()];
    }
  }

  return [];
};

export const normalizePermissionInput = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (value && typeof value === "object") return value;
  return null;
};

export const hasUsablePermissions = (permissions) => {
  if (permissions === "*") return true;
  if (Array.isArray(permissions)) return permissions.length > 0;
  if (permissions && typeof permissions === "object") {
    return Object.keys(permissions).length > 0;
  }
  return false;
};

export const hasWildcardAccess = (
  permissions,
  { includePlatform = false } = {}
) => {
  if (permissions === "*" || permissions === "school.*") return true;
  if (includePlatform && permissions === "platform.*") return true;

  if (Array.isArray(permissions)) {
    return (
      permissions.includes("*") ||
      permissions.includes("school.*") ||
      (includePlatform && permissions.includes("platform.*"))
    );
  }

  return false;
};

/**
 * Single source of truth for module/operation permission matching.
 * Supports flat string arrays (`school.<m>.<op>`, `<m>.<op>`, wildcards,
 * `.manage`) and legacy nested objects (`{ [module]: { read, add, ... } }`).
 */
export const matchModulePermission = (
  permissions,
  module,
  operation,
  {
    allowModuleWildcard = false,
    allowManage = true,
    allowLegacyManage = false,
    allowExtendedAliases = false,
    allowNestedSchoolObject = false,
    includePlatformWildcard = false,
    scope = "school",
  } = {}
) => {
  if (!module || !operation || !permissions) return false;

  if (
    hasWildcardAccess(permissions, {
      includePlatform: includePlatformWildcard,
    })
  ) {
    return true;
  }

  if (Array.isArray(permissions) || typeof permissions === "string") {
    const list = normalizePermissions(permissions);
    if (
      hasWildcardAccess(list, {
        includePlatform: includePlatformWildcard,
      })
    ) {
      return true;
    }

    const prefix = scope ? `${scope}.${module}.` : `${module}.`;
    if (allowManage && (list.includes(`${prefix}manage`) || (allowExtendedAliases && list.includes(`${module}.manage`)))) {
      return true;
    }
    if (allowModuleWildcard && list.includes(`${prefix}*`)) {
      return true;
    }

    if (allowExtendedAliases) {
      const aliases = EXTENDED_OPERATION_ALIASES[operation] || [operation];
      return aliases.some(
        (alias) =>
          list.includes(`${prefix}${alias}`) ||
          list.includes(`${module}.${alias}`)
      );
    }

    const normalizedOperation = normalizeOperation(operation);
    return list.includes(`${prefix}${normalizedOperation}`);
  }

  if (typeof permissions === "object") {
    const modulePermissions =
      permissions?.[module] ??
      (allowNestedSchoolObject ? permissions?.school?.[module] : undefined);

    if (!modulePermissions) return false;
    if (allowNestedSchoolObject && modulePermissions === true) return true;
    if (typeof modulePermissions !== "object") return false;

    const normalizedOperation = normalizeOperation(operation);
    const legacyOperation =
      LEGACY_OPERATION_MAP[normalizedOperation] || operation;

    if (allowLegacyManage && modulePermissions.manage) {
      return true;
    }

    return Boolean(
      modulePermissions[legacyOperation] ??
        modulePermissions[normalizedOperation]
    );
  }

  return false;
};

export const hasPermission = (permissions, requestedPermission) => {
  const normalizedPermissions = normalizePermissions(permissions);
  const requested = String(requestedPermission || "").trim();

  if (!requested) return true;

  if (hasWildcardAccess(normalizedPermissions, { includePlatform: true })) {
    return true;
  }

  if (normalizedPermissions.includes(requested)) {
    return true;
  }

  const parts = requested.split(".");
  if (parts.length >= 3) {
    const [scope, module, ...rest] = parts;
    return matchModulePermission(normalizedPermissions, module, rest.join("."), {
      scope,
      allowModuleWildcard: true,
      allowManage: true,
      includePlatformWildcard: true,
    });
  }

  return false;
};

export const hasAnyPermission = (permissions, requestedPermissions = []) =>
  requestedPermissions.some((permission) =>
    hasPermission(permissions, permission)
  );

export const hasAllPermissions = (permissions, requestedPermissions = []) =>
  requestedPermissions.every((permission) =>
    hasPermission(permissions, permission)
  );

/**
 * Pure role + permission evaluator wrapped by `usePermissions`.
 */
export const evaluateUserPermissions = ({
  role: rawRole,
  authPermissions: rawAuthPermissions,
  storedPermissions: rawStoredPermissions,
  module,
  operation,
}) => {
  const role = normalizeRole(rawRole);

  let permissions = normalizePermissionInput(rawAuthPermissions);
  const storedPermissions = normalizePermissionInput(rawStoredPermissions);

  const authPermissionsAreEmpty =
    permissions === null ||
    (Array.isArray(permissions) && permissions.length === 0);

  if (authPermissionsAreEmpty) {
    permissions = storedPermissions;
  }

  if (PLATFORM_ONLY_ROLES.has(role)) {
    return operation ? false : { ...EMPTY_MODULE_PERMISSIONS };
  }

  if (FULL_ACCESS_ROLES.has(role)) {
    if (operation) {
      if (isReviewOperation(operation)) {
        return canRoleReviewPreparation(role, module);
      }
      if (isTeacherAuthoredOperationBlocked(role, module, operation)) {
        return false;
      }
      return true;
    }

    const result = getFullPermissions();
    if (TEACHER_AUTHORED_MODULES.has(module)) {
      result.add = false;
      result.edit = false;
    }
    return result;
  }

  if (!permissions) {
    return operation ? false : { ...EMPTY_MODULE_PERMISSIONS };
  }

  if (hasWildcardAccess(permissions)) {
    if (operation) {
      if (isReviewOperation(operation)) {
        return canRoleReviewPreparation(role, module);
      }
      if (isTeacherAuthoredOperationBlocked(role, module, operation)) {
        return false;
      }
      return true;
    }

    const result = getFullPermissions();
    if (
      TEACHER_AUTHORED_MODULES.has(module) &&
      NON_TEACHER_ADMIN_ROLES.has(role)
    ) {
      result.add = false;
      result.edit = false;
    }
    return result;
  }

  if (!module) {
    return permissions;
  }

  const checkOperation = (op) => {
    if (isReviewOperation(op)) {
      return (
        canRoleReviewPreparation(role, module) &&
        matchModulePermission(permissions, module, "update")
      );
    }
    if (isTeacherAuthoredOperationBlocked(role, module, op)) {
      return false;
    }
    return matchModulePermission(permissions, module, op);
  };

  if (operation) {
    return checkOperation(operation);
  }

  return {
    read: checkOperation("read"),
    add: checkOperation("add"),
    edit: checkOperation("edit"),
    delete: checkOperation("delete"),
  };
};
