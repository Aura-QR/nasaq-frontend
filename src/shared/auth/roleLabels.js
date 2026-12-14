import { ROLES } from "./roles.js";

export const ROLE_LABELS = {
  [ROLES.OWNER]: "مالك المدرسة",
  [ROLES.SUPERVISOR]: "مدير المدرسة",
  [ROLES.MANAGER]: "مساعد إداري",
  [ROLES.TEACHER]: "معلم",
  [ROLES.STUDENT]: "طالب",
  [ROLES.STAFF]: "موظف خدمات",
  [ROLES.SUPER_ADMIN]: "مدير المنصة",
};

export const getRoleLabel = (role) =>
  ROLE_LABELS[String(role || "").toUpperCase()] || "";
