
export const discountLabel = (d) =>
  d?.type === "fixed"
    ? `${Number(d?.amount || 0).toLocaleString("ar-SA")} ريال`
    : `${Number(d?.percentage || 0)}%`;
export const discountPayload = (d) =>
  d.type === "fixed"
    ? { type: "fixed", amount: Number(d.amount) }
    : { type: "percentage", percentage: Number(d.percentage) };
