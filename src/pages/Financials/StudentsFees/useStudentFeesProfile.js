import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import { payAdditionalFee } from "@/APIs/financials/additionalFees";
import { cancelFeeItemSale } from "@/APIs/financials/feeItems";
import { refundTuitionInstallment } from "@/APIs/financials/financialRecordCorrections";
import {
  payTuitionInstallment,
  switchTuitionInstallmentPlan,
} from "@/APIs/financials/financialRecords";
import { formatMoney, getErrorMessage } from "@/utils/financial/financialUtils";
import { translateGender } from "@/utils/helpers/translateGender";
import { useDiscounts } from "@/utils/hooks/apis/financials/useDiscounts";
import { useFinancialAcademicYears } from "@/utils/hooks/apis/financials/useFinancialAcademicYears";
import { useFinancialRecord } from "@/utils/hooks/apis/financials/useFinancialRecord";
import { useInstallmentPlans } from "@/utils/hooks/apis/financials/useInstallmentPlans";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  asArray,
  buildPaymentHistory,
  computeAdditionalRemaining,
  computeBusSummary,
  computeTripsRemaining,
  computeTuitionSummary,
  filterActiveDiscounts,
  filterAvailableInstallmentPlans,
  getStudentName,
  idOf,
  mapAdditionalFeeRows,
  numberOf,
} from "./studentFeesProfile.logic";

export const useStudentFeesProfile = () => {
  const { studentId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedAcademicYearId = searchParams.get("academicYearId") || "";
  const navigate = useNavigate();

  const { financialRecord, loading, refetch } = useFinancialRecord(
    studentId,
    requestedAcademicYearId
  );

  const permissions = usePermissions("financial");

  // A tuition payment picked from the history to void, and the additional
  // fee whose payment history is open.
  const [voidTarget, setVoidTarget] = useState(null);
  const [historyFee, setHistoryFee] = useState(null);

  const { getAcademicYearLabel } = useFinancialAcademicYears(
    financialRecord?.academicYearId ? [financialRecord.academicYearId] : []
  );

  const [payOpen, setPayOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedInstallment, setSelectedInstallment] = useState(null);
  const [switchPlanOpen, setSwitchPlanOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [switchPlanLoading, setSwitchPlanLoading] = useState(false);
  const [additionalPayOpen, setAdditionalPayOpen] = useState(false);
  const [selectedAdditionalFee, setSelectedAdditionalFee] = useState(null);
  const [additionalPayLoading, setAdditionalPayLoading] = useState(false);

  const { discounts, loading: discountsLoading } = useDiscounts();
  const { installmentPlans, loading: installmentPlansLoading } =
    useInstallmentPlans();

  const student =
    financialRecord?.studentId || financialRecord?.student || {};
  const cls = financialRecord?.classId || financialRecord?.class || {};
  const tuition = financialRecord?.tuition || {};

  const tuitionSummary = computeTuitionSummary(tuition);
  const {
    installments,
    netFee,
    totalPaid,
    remaining,
    tuitionStatus,
    discount,
    surchargeAmount,
    surchargePercentage,
    discountAmount,
    originalFee,
    summaryCellCount,
  } = tuitionSummary;

  const academicYearId = idOf(
    financialRecord?.academicYearId ||
      requestedAcademicYearId ||
      cls?.academicYearId
  );

  const academicYearLabel = getAcademicYearLabel(academicYearId);

  const className = cls?.roomNumber
    ? `${cls.roomNumber} - ${translateGender(cls?.gender, "class") || ""}`
    : cls?.name || "—";

  const currentPlan =
    financialRecord?.installmentPlanId ||
    financialRecord?.installmentPlan ||
    tuition?.installmentPlanId ||
    null;

  const currentPlanId = idOf(currentPlan);
  const planName = currentPlan?.name || "—";

  const paymentHistory = useMemo(
    () => buildPaymentHistory(installments),
    [installments]
  );

  const additionalFees = asArray(
    financialRecord?.additionalFees ||
      financialRecord?.additionalFeeAssignments ||
      financialRecord?.studentAdditionalFees
  );

  const additionalFeeRows = mapAdditionalFeeRows(additionalFees);
  const additionalRemaining = computeAdditionalRemaining(additionalFees);

  const bus = financialRecord?.bus || {};
  const { busPaid, busRemaining } = computeBusSummary(bus);

  const trips = asArray(financialRecord?.trips);
  const tripsRemaining = computeTripsRemaining(trips);

  const activeDiscounts = filterActiveDiscounts(discounts);
  const availableInstallmentPlans = filterAvailableInstallmentPlans(
    installmentPlans,
    currentPlanId
  );

  const selectedPlan =
    availableInstallmentPlans.find((item) => idOf(item) === selectedPlanId) ||
    null;

  const handleOpenPay = (installment) => {
    setSelectedInstallment(installment);
    setPayOpen(true);
  };

  const handleOpenRefund = (installment) => {
    setSelectedInstallment(installment);
    setRefundOpen(true);
  };

  const handleOpenSwitchPlan = () => {
    if (totalPaid > 0) {
      toast.error("لا يمكن تغيير خطة التقسيط بعد تسجيل دفعات");
      return;
    }

    setSelectedPlanId("");
    setSwitchPlanOpen(true);
  };

  const handleSwitchPlan = async () => {
    if (!studentId || !selectedPlanId) {
      toast.error("اختر خطة تقسيط أولًا");
      return;
    }

    if (!permissions?.edit) {
      toast.error("ليس لديك صلاحية تغيير خطة التقسيط");
      return;
    }

    if (totalPaid > 0) {
      toast.error("لا يمكن تغيير خطة التقسيط بعد تسجيل دفعات");
      return;
    }

    setSwitchPlanLoading(true);

    const response = await switchTuitionInstallmentPlan(
      studentId,
      selectedPlanId
    );

    if (response?.status) {
      toast.success(response?.message || "تم تغيير خطة التقسيط بنجاح");
      setSwitchPlanOpen(false);
      setSelectedPlanId("");
      await refetch();
    } else {
      toast.error(getErrorMessage(response, "تعذر تغيير خطة التقسيط"));
    }

    setSwitchPlanLoading(false);
  };

  const closeDialogs = () => {
    setPayOpen(false);
    setRefundOpen(false);
    setSelectedInstallment(null);
  };

  const handlePay = async (formData) => {
    if (!studentId || !selectedInstallment) {
      return;
    }

    if (!permissions?.edit) {
      toast.error("ليس لديك صلاحية تسجيل الدفعات");
      return;
    }

    const amount = Number(formData.amount);
    const installmentAmount = numberOf(selectedInstallment?.amount);
    const paidAmount = numberOf(selectedInstallment?.paidAmount);
    const installmentRemaining = Math.max(installmentAmount - paidAmount, 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("أدخل مبلغًا أكبر من صفر");
      return;
    }

    if (amount > installmentRemaining) {
      toast.error(
        `المبلغ لا يمكن أن يتجاوز المتبقي ${formatMoney(installmentRemaining)}`
      );
      return;
    }

    setActionLoading(true);

    const payload = {
      installmentNumber: Number(selectedInstallment?.installmentNumber),
      amount,
      paidAt: formData.paidAt,
      notes: formData.notes || undefined,
      ...(academicYearId ? { academicYearId } : {}),
    };

    const response = await payTuitionInstallment(studentId, payload);

    if (response?.status) {
      toast.success(response?.message || "تم تسجيل الدفعة بنجاح");
      closeDialogs();
      await refetch();
    } else {
      toast.error(getErrorMessage(response, "تعذر تسجيل الدفعة"));
    }

    setActionLoading(false);
  };

  const handleRefund = async (formData) => {
    if (!studentId || !selectedInstallment) {
      return;
    }

    if (!permissions?.edit) {
      toast.error("ليس لديك صلاحية استرداد الدفعات");
      return;
    }

    const amount = Number(formData.amount);
    const paidAmount = numberOf(selectedInstallment?.paidAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("أدخل مبلغ استرداد صحيح");
      return;
    }

    if (amount > paidAmount) {
      toast.error(
        `قيمة الاسترداد لا يمكن أن تتجاوز المدفوع ${formatMoney(paidAmount)}`
      );
      return;
    }

    if (!String(formData.reason || "").trim()) {
      toast.error("سبب الاسترداد مطلوب");
      return;
    }

    setActionLoading(true);

    const response = await refundTuitionInstallment(
      studentId,
      selectedInstallment?.installmentNumber,
      {
        installmentNumber: Number(selectedInstallment?.installmentNumber),
        amount,
        reason: formData.reason.trim(),
        refundedAt: formData.refundedAt || undefined,
        ...(academicYearId ? { academicYearId } : {}),
      }
    );

    if (response?.status) {
      toast.success(response?.message || "تم تسجيل الاسترداد بنجاح");
      closeDialogs();
      await refetch();
    } else {
      toast.error(getErrorMessage(response, "تعذر تسجيل الاسترداد"));
    }

    setActionLoading(false);
  };

  const handleAdditionalFeePayment = async (formData) => {
    if (!studentId || !selectedAdditionalFee) {
      return;
    }

    if (!permissions?.edit) {
      toast.error("ليس لديك صلاحية تسجيل سداد الرسوم الإضافية");
      return;
    }

    const amount = Number(formData.amount);
    const expectedAmount = Number(selectedAdditionalFee.remaining);

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("أدخل مبلغ سداد صحيح");
      return;
    }

    if (Math.abs(amount - expectedAmount) > 0.000001) {
      toast.error(
        `يجب سداد المبلغ المستحق كاملًا: ${formatMoney(expectedAmount)}`
      );
      return;
    }

    if (requestedAcademicYearId && academicYearId !== requestedAcademicYearId) {
      toast.error("تعذر التحقق من سجل السنة الدراسية المحددة");
      return;
    }

    setAdditionalPayLoading(true);

    const response = await payAdditionalFee(
      studentId,
      selectedAdditionalFee.feeId,
      {
        ...(academicYearId ? { academicYearId } : {}),
        amount,
        paidAt: formData.paidAt,
        notes: formData.notes || undefined,
      }
    );

    if (response?.status) {
      toast.success(response?.message || "تم تسجيل سداد الرسم الإضافي بنجاح");
      setAdditionalPayOpen(false);
      setSelectedAdditionalFee(null);
      await refetch();
    } else {
      toast.error(getErrorMessage(response, "تعذر تسجيل سداد الرسم الإضافي"));
    }

    setAdditionalPayLoading(false);
  };

  const handleCancelFeeItemSale = async (item) => {
    if (!window.confirm(`إلغاء بيع «${item.name}»؟`)) return;
    const r = await cancelFeeItemSale(
      studentId,
      item.feeId,
      academicYearId ? { academicYearId } : undefined
    );
    if (r?.status) {
      toast.success(r?.message || "تم إلغاء البيع");
      await refetch();
    } else {
      toast.error(r?.message || r || "تعذر إلغاء البيع");
    }
  };

  const handleOpenAdditionalPay = (item) => {
    setSelectedAdditionalFee(item);
    setAdditionalPayOpen(true);
  };

  const handleCloseAdditionalPay = () => {
    if (!additionalPayLoading) {
      setAdditionalPayOpen(false);
      setSelectedAdditionalFee(null);
    }
  };

  const handleCloseSwitchPlan = () => {
    if (!switchPlanLoading) {
      setSwitchPlanOpen(false);
      setSelectedPlanId("");
    }
  };

  return {
    studentId,
    navigate,
    financialRecord,
    loading,
    refetch,
    permissions,
    voidTarget,
    setVoidTarget,
    historyFee,
    setHistoryFee,
    payOpen,
    refundOpen,
    actionLoading,
    selectedInstallment,
    switchPlanOpen,
    selectedPlanId,
    setSelectedPlanId,
    switchPlanLoading,
    additionalPayOpen,
    selectedAdditionalFee,
    additionalPayLoading,
    discountsLoading,
    installmentPlansLoading,
    studentName: getStudentName(student),
    tuition,
    installments,
    netFee,
    totalPaid,
    remaining,
    tuitionStatus,
    discount,
    surchargeAmount,
    surchargePercentage,
    discountAmount,
    originalFee,
    summaryCellCount,
    academicYearId,
    academicYearLabel,
    className,
    planName,
    paymentHistory,
    additionalFees,
    additionalFeeRows,
    additionalRemaining,
    bus,
    busPaid,
    busRemaining,
    trips,
    tripsRemaining,
    activeDiscounts,
    availableInstallmentPlans,
    selectedPlan,
    handleOpenPay,
    handleOpenRefund,
    handleOpenSwitchPlan,
    handleSwitchPlan,
    handleCloseSwitchPlan,
    closeDialogs,
    handlePay,
    handleRefund,
    handleAdditionalFeePayment,
    handleCancelFeeItemSale,
    handleOpenAdditionalPay,
    handleCloseAdditionalPay,
  };
};
