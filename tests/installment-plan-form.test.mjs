import test from "node:test";
import assert from "node:assert/strict";

import {
  buildInstallmentPlanPayload,
  extractDueDates,
  mapDiscountOptions,
  mapInstallmentPlanToForm,
  toInputDate,
} from "../src/pages/Financials/InstallmentPlans/installmentPlanForm.logic.js";

test("mapDiscountOptions formats percentage and inactive suffix and filters missing ids", () => {
  const options = mapDiscountOptions([
    { _id: "d1", name: "الأخوة", percentage: 15, isActive: true },
    { id: "d2", name: "قديم", percentage: 10, isActive: false },
    { name: "بدون معرف" },
  ]);

  assert.equal(options.length, 2);
  assert.equal(options[0].displayName, "الأخوة (15%)");
  assert.equal(options[1].displayName, "قديم (10%) - غير نشط");
});

test("mapInstallmentPlanToForm and toInputDate normalize dates and linked discount", () => {
  assert.equal(toInputDate("2026-09-15T00:00:00.000Z"), "2026-09-15");
  assert.equal(toInputDate("not-a-date"), "");

  const form = mapInstallmentPlanToForm({
    name: "خطة 3 دفعات",
    numberOfInstallments: 2,
    dueDates: ["2026-09-01T00:00:00.000Z", "2026-12-01T00:00:00.000Z"],
    isActive: true,
    linkedDiscountId: { _id: "disc1" },
  });

  assert.deepEqual(form.dueDates, ["2026-09-01", "2026-12-01"]);
  assert.equal(form.linkedDiscountId, "disc1");
});

test("buildInstallmentPlanPayload differentiates create vs edit and sends null on discount unlink", () => {
  const dueDates = extractDueDates(
    { dueDates: ["2026-09-01", "2026-12-01"] },
    2
  );
  assert.equal(dueDates.length, 2);

  const createPayload = buildInstallmentPlanPayload(
    {
      name: "خطة",
      description: "",
      numberOfInstallments: "2",
      isDefault: true,
      linkedDiscountId: "",
    },
    { isEdit: false, dueDates }
  );
  assert.deepEqual(createPayload, {
    name: "خطة",
    description: undefined,
    numberOfInstallments: 2,
    dueDates,
    isDefault: true,
    linkedDiscountId: undefined,
  });

  const editUnlink = buildInstallmentPlanPayload(
    {
      name: "خطة",
      description: "وصف",
      numberOfInstallments: 2,
      isActive: false,
      linkedDiscountId: "",
    },
    { isEdit: true, dueDates, previousLinkedDiscountId: "disc1" }
  );
  assert.equal(editUnlink.linkedDiscountId, null);
  assert.equal(editUnlink.isActive, false);

  const editNoPrevDiscount = buildInstallmentPlanPayload(
    {
      name: "خطة",
      description: "",
      numberOfInstallments: 2,
      isActive: true,
      linkedDiscountId: "",
    },
    { isEdit: true, dueDates, previousLinkedDiscountId: "" }
  );
  assert.equal("linkedDiscountId" in editNoPrevDiscount, false);
});
