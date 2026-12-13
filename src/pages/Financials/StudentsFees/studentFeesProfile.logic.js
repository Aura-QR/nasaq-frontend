export const numberOf = (...values) => {
  for (const value of values) {
    const numeric = Number(value);

    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      Number.isFinite(numeric)
    ) {
      return numeric;
    }
  }

  return 0;
};

export const idOf = (value) => {
  if (value && typeof value === "object") {
    return String(value?._id || value?.id || "").trim();
  }

  return String(value || "").trim();
};

export const asArray = (value) => (Array.isArray(value) ? value : []);

export const getStudentName = (student) =>
  student?.name ||
  [student?.firstName, student?.fatherName, student?.familyName]
    .filter(Boolean)
    .join(" ") ||
  student?.username ||
  "—";

export const getEffectiveFee = (value) => {
  if (!value) {
    return 0;
  }

  if (value?.discount || value?.discountApplied) {
    return numberOf(
      value?.netFee,
      value?.amountAfterDiscount,
      value?.fee,
      value?.amount
    );
  }

  return numberOf(value?.netFee, value?.fee, value?.amount);
};

export const derivedStatus = (installments) => {
  const rows = asArray(installments);

  if (rows.length > 0 && rows.every((item) => item?.status === "paid")) {
    return "paid";
  }

  const hasProgress = rows.some((item) => numberOf(item?.paidAmount) > 0);

  if (hasProgress) {
    return "partial";
  }

  return "unpaid";
};

export const statusLabel = (status) =>
  status === "paid"
    ? "مدفوع بالكامل"
    : status === "partial"
      ? "جزئي"
      : "غير مدفوع";

export const statusChipSx = (status) => {
  if (status === "paid") {
    return {
      color: "#237449",
      bgcolor: "rgba(116,201,154,.16)",
      border: "1px solid rgba(116,201,154,.28)",
    };
  }

  if (status === "partial") {
    return {
      color: "var(--color-gold-dark)",
      bgcolor: "var(--color-gold-soft)",
      border: "1px solid rgba(211,164,79,.22)",
    };
  }

  return {
    color: "var(--color-muted)",
    bgcolor: "rgba(36,74,112,.06)",
    border: "1px solid rgba(36,74,112,.10)",
  };
};

export const getPaymentDate = (event) =>
  event?.refundedAt || event?.paidAt || event?.createdAt || event?.date;

export const computeTuitionSummary = (tuition = {}) => {
  const installments = asArray(tuition?.installments);
  const netFee = getEffectiveFee(tuition);
  const totalPaid = numberOf(tuition?.totalPaid, tuition?.paidAmount);
  const remaining = Math.max(netFee - totalPaid, 0);
  const tuitionStatus = derivedStatus(installments);
  const discount = tuition?.discount || null;

  /*
   * The expatriate surcharge (tuition.surcharge) is added to the fee before
   * any discount, and the discount is taken off that total. It was never
   * shown, so a non-local student's 2,000 read as a net 2,400 with nothing
   * explaining the 400.
   */
  const surchargeAmount = numberOf(tuition?.surcharge?.amount);
  const surchargePercentage = numberOf(tuition?.surcharge?.percentage);
  const discountAmount = numberOf(
    discount?.discountAmount,
    tuition?.discountAmount
  );

  /*
   * The server sends tuition.fee as the net fee once a discount applies, so
   * the original fee is rebuilt from the parts: net + discount − surcharge.
   */
  const originalFee =
    tuition?.netFee !== undefined && tuition?.netFee !== null
      ? Math.max(netFee + discountAmount - surchargeAmount, 0)
      : numberOf(tuition?.fee, tuition?.originalFee);

  const summaryCellCount =
    3 + (surchargeAmount > 0 ? 1 : 0) + (discountAmount > 0 ? 1 : 0);

  return {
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
  };
};

export const buildPaymentHistory = (installments = []) =>
  asArray(installments)
    .flatMap((installment) =>
      asArray(installment?.payments).map((event, index) => ({
        ...event,
        installmentNumber: installment?.installmentNumber,
        paymentIndex: index,
        eventKey: event?._id || `${installment?.installmentNumber}-${index}`,
      }))
    )
    .sort(
      (a, b) =>
        new Date(getPaymentDate(b) || 0).getTime() -
        new Date(getPaymentDate(a) || 0).getTime()
    );

export const mapAdditionalFeeRows = (additionalFees = []) =>
  asArray(additionalFees).map((item) => {
    const source =
      item?.additionalFeeId || item?.additionalFee || item?.feeId || {};

    const amount = numberOf(
      item?.netFee,
      item?.fee,
      item?.amount,
      source?.amount
    );

    const paid = numberOf(item?.totalPaid, item?.paidAmount);

    return {
      raw: item,
      feeId: idOf(source) || idOf(item?.feeId) || idOf(item),
      name: item?.name || source?.name || "رسم إضافي",
      amount,
      paid,
      remaining: Math.max(amount - paid, 0),
      status:
        item?.status ||
        (amount > 0 && paid >= amount
          ? "paid"
          : paid > 0
            ? "partial"
            : "unpaid"),
    };
  });

export const computeAdditionalRemaining = (additionalFees = []) =>
  asArray(additionalFees).reduce((sum, item) => {
    const fee = numberOf(
      item?.netFee,
      item?.fee,
      item?.amount,
      item?.additionalFeeId?.amount,
      item?.additionalFee?.amount
    );

    const paid = numberOf(item?.totalPaid, item?.paidAmount);
    return sum + Math.max(fee - paid, 0);
  }, 0);

export const computeBusSummary = (bus = {}) => {
  const busFee = bus?.enrolled ? getEffectiveFee(bus) : 0;
  const busPaid = bus?.enrolled ? numberOf(bus?.totalPaid, bus?.paidAmount) : 0;
  const busRemaining = Math.max(busFee - busPaid, 0);
  return { busFee, busPaid, busRemaining };
};

export const computeTripsRemaining = (trips = []) =>
  asArray(trips).reduce((sum, trip) => {
    const fee = getEffectiveFee(trip);
    const paid = numberOf(trip?.totalPaid, trip?.paidAmount);
    return sum + Math.max(fee - paid, 0);
  }, 0);

export const filterActiveDiscounts = (discounts = []) =>
  asArray(discounts).filter((item) => item?.isActive);

export const filterAvailableInstallmentPlans = (
  installmentPlans = [],
  currentPlanId = ""
) =>
  asArray(installmentPlans).filter(
    (item) => item?.isActive !== false && idOf(item) !== currentPlanId
  );
