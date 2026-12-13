import { colorTokens } from "../../../utils/theme/colorTokens.js";

export const STUDENT_FINANCIAL_COLORS = {
  navy: colorTokens.navy,
  deepNavy: colorTokens.navyDeep,
  blue: colorTokens.blue,
  blueLight: colorTokens.blueLight,
  green: colorTokens.green,
  greenLight: colorTokens.greenLight,
  red: colorTokens.red,
  redLight: colorTokens.redLight,
  gold: colorTokens.gold,
  goldLight: colorTokens.goldPale,
  purple: colorTokens.purple,
  purpleLight: colorTokens.purpleLight,
  gray: colorTokens.gray,
  grayLight: colorTokens.grayLight,
  border: colorTokens.financialBorder,
};

export const FEE_STATUS_LABELS = {
  paid: "مدفوعة",
  partial: "مدفوعة جزئيًا",
  unpaid: "غير مدفوعة",
};

export const INSTALLMENT_TABLE_COLUMNS = [
  "القسط",
  "المبلغ",
  "المدفوع",
  "الاستحقاق",
  "الحالة",
];

export const normalizeStatus = (status) =>
  String(status || "unpaid")
    .trim()
    .toLowerCase();

export const getStatusTheme = (status, variant = "default") => {
  const value = normalizeStatus(status);

  if (value === "paid") {
    return {
      color: STUDENT_FINANCIAL_COLORS.green,
      background: STUDENT_FINANCIAL_COLORS.greenLight,
    };
  }

  if (variant === "record") {
    if (value === "partial") {
      return {
        color: STUDENT_FINANCIAL_COLORS.gold,
        background: STUDENT_FINANCIAL_COLORS.goldLight,
      };
    }

    return {
      color: STUDENT_FINANCIAL_COLORS.red,
      background: STUDENT_FINANCIAL_COLORS.redLight,
    };
  }

  if (value === "partial" || value === "pending") {
    return {
      color: STUDENT_FINANCIAL_COLORS.gold,
      background: STUDENT_FINANCIAL_COLORS.goldLight,
    };
  }

  if (value === "overdue") {
    return {
      color: STUDENT_FINANCIAL_COLORS.red,
      background: STUDENT_FINANCIAL_COLORS.redLight,
    };
  }

  return {
    color: STUDENT_FINANCIAL_COLORS.blue,
    background: STUDENT_FINANCIAL_COLORS.blueLight,
  };
};

export const computeFeeTotals = (section) => {
  const fee = Number(section?.discount ? section?.netFee : section?.fee || 0);
  const totalPaid = Number(section?.totalPaid || 0);
  const remaining = Math.max(fee - totalPaid, 0);

  return { fee, totalPaid, remaining };
};

export const getTripRemaining = (trip) => {
  if (trip?.remaining !== undefined && trip?.remaining !== null) {
    const value = Number(trip.remaining);
    return Number.isFinite(value) ? value : 0;
  }

  return computeFeeTotals(trip).remaining;
};

export const normalizeId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value?._id || value?.id || "").trim();
  }

  return String(value).trim();
};

export const getDirectAcademicYearName = (record) => {
  const academicYearId = record?.academicYearId;

  if (academicYearId && typeof academicYearId === "object") {
    return academicYearId?.name || academicYearId?.title || "";
  }

  const academicYear = record?.academicYear;

  if (academicYear && typeof academicYear === "object") {
    return academicYear?.name || academicYear?.title || "";
  }

  if (typeof academicYear === "string") {
    return academicYear;
  }

  return "";
};

export const resolveAcademicYearLabel = (
  record,
  academicYearId,
  getAcademicYearLabel
) => {
  const directName = getDirectAcademicYearName(record);

  if (directName) {
    return directName;
  }

  if (!academicYearId) {
    return "غير محددة";
  }

  const resolved = getAcademicYearLabel?.(academicYearId);

  if (resolved && resolved !== "—" && resolved !== academicYearId) {
    return resolved;
  }

  return "غير محددة";
};

export const sortInstallments = (installments) => {
  const list = Array.isArray(installments) ? installments : [];

  return [...list].sort((a, b) => {
    const aNumber = Number(a?.installmentNumber);
    const bNumber = Number(b?.installmentNumber);

    const aHasNumber = Number.isFinite(aNumber);
    const bHasNumber = Number.isFinite(bNumber);

    if (aHasNumber && bHasNumber && aNumber !== bNumber) {
      return aNumber - bNumber;
    }

    if (aHasNumber && !bHasNumber) {
      return -1;
    }

    if (!aHasNumber && bHasNumber) {
      return 1;
    }

    const aDate = new Date(a?.dueDate || 0).getTime();
    const bDate = new Date(b?.dueDate || 0).getTime();

    return (Number.isNaN(aDate) ? 0 : aDate) - (Number.isNaN(bDate) ? 0 : bDate);
  });
};
