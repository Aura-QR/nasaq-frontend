export const toInputDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

export const getLinkedDiscountId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value?._id || value?.id || "";
};

export const mapDiscountOptions = (discounts = []) =>
  (discounts || [])
    .map((discount) => ({
      ...discount,
      id: discount?._id || discount?.id || "",
      displayName: `${discount?.name || "خصم"}${
        discount?.percentage !== undefined && discount?.percentage !== null
          ? ` (${discount.percentage}%)`
          : ""
      }${discount?.isActive === false ? " - غير نشط" : ""}`,
    }))
    .filter((discount) => Boolean(discount.id));

export const extractDueDates = (formValues, count) =>
  Array.from(
    { length: Math.max(0, Number(count) || 0) },
    (_, index) => formValues?.dueDates?.[index]
  ).filter(Boolean);

export const mapInstallmentPlanToForm = (installmentPlan) => ({
  name: installmentPlan?.name || "",
  description: installmentPlan?.description || "",
  numberOfInstallments: Number(installmentPlan?.numberOfInstallments || 0),
  dueDates: (installmentPlan?.dueDates || []).map(toInputDate),
  isActive: Boolean(installmentPlan?.isActive),
  linkedDiscountId: getLinkedDiscountId(installmentPlan?.linkedDiscountId),
});

export const buildInstallmentPlanPayload = (
  formValues,
  { isEdit = false, dueDates = [], previousLinkedDiscountId = "" } = {}
) => {
  if (isEdit) {
    const payload = {
      name: formValues.name,
      description: formValues.description || undefined,
      numberOfInstallments: Number(formValues.numberOfInstallments),
      dueDates,
      isActive: Boolean(formValues.isActive),
    };

    const nextLinkedDiscountId = formValues.linkedDiscountId || "";
    if (nextLinkedDiscountId) {
      payload.linkedDiscountId = nextLinkedDiscountId;
    } else if (previousLinkedDiscountId) {
      // null يسمح بفك الارتباط عند اختيار "بدون خصم مرتبط".
      payload.linkedDiscountId = null;
    }

    return payload;
  }

  return {
    name: formValues.name,
    description: formValues.description || undefined,
    numberOfInstallments: Number(formValues.numberOfInstallments),
    dueDates,
    isDefault: Boolean(formValues.isDefault),
    linkedDiscountId: formValues.linkedDiscountId || undefined,
  };
};
