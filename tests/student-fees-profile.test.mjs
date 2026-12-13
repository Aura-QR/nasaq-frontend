import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPaymentHistory,
  computeAdditionalRemaining,
  computeBusSummary,
  computeTripsRemaining,
  computeTuitionSummary,
  derivedStatus,
  filterActiveDiscounts,
  filterAvailableInstallmentPlans,
  getStudentName,
  mapAdditionalFeeRows,
  statusLabel,
} from "../src/pages/Financials/StudentsFees/studentFeesProfile.logic.js";

test("computeTuitionSummary rebuilds original fee from net + discount - surcharge and counts summary cells", () => {
  // Original 2000 + surcharge 400 = 2400; 10% discount = 240 -> net 2160
  const summary = computeTuitionSummary({
    netFee: 2160,
    totalPaid: 1000,
    surcharge: { amount: 400, percentage: 20 },
    discount: { name: "أشقاء", discountAmount: 240, percentage: 10 },
    installments: [
      { installmentNumber: 1, amount: 1080, paidAmount: 1000, status: "partial" },
      { installmentNumber: 2, amount: 1080, paidAmount: 0, status: "unpaid" },
    ],
  });

  assert.equal(summary.originalFee, 2000);
  assert.equal(summary.surchargeAmount, 400);
  assert.equal(summary.discountAmount, 240);
  assert.equal(summary.netFee, 2160);
  assert.equal(summary.remaining, 1160);
  assert.equal(summary.tuitionStatus, "partial");
  assert.equal(summary.summaryCellCount, 5);
});

test("derivedStatus, statusLabel, and getStudentName handle all states and fallbacks", () => {
  assert.equal(derivedStatus([{ status: "paid" }, { status: "paid" }]), "paid");
  assert.equal(derivedStatus([{ status: "unpaid", paidAmount: 50 }]), "partial");
  assert.equal(derivedStatus([]), "unpaid");

  assert.equal(statusLabel("paid"), "مدفوع بالكامل");
  assert.equal(statusLabel("partial"), "جزئي");
  assert.equal(statusLabel("unpaid"), "غير مدفوع");

  assert.equal(getStudentName({ firstName: "أحمد", fatherName: "علي", familyName: "حسن" }), "أحمد علي حسن");
  assert.equal(getStudentName({}), "—");
});

test("buildPaymentHistory flattens installments and sorts newest first across paidAt/refundedAt", () => {
  const history = buildPaymentHistory([
    {
      installmentNumber: 1,
      payments: [
        { _id: "p1", amount: 500, paidAt: "2026-09-01T10:00:00Z" },
        { _id: "p2", amount: 200, refundedAt: "2026-09-10T10:00:00Z" },
      ],
    },
    {
      installmentNumber: 2,
      payments: [{ amount: 300, paidAt: "2026-09-05T10:00:00Z" }],
    },
  ]);

  assert.deepEqual(
    history.map((e) => e.eventKey),
    ["p2", "2-0", "p1"]
  );
  assert.equal(history[1].installmentNumber, 2);
});

test("additional fees, bus, trips, discounts, and installment plan filters compute totals accurately", () => {
  const fees = [
    { additionalFeeId: { _id: "f1", name: "كتب", amount: 300 }, paidAmount: 300 },
    { feeId: "f2", name: "زي", amount: 200, totalPaid: 50 },
  ];
  const rows = mapAdditionalFeeRows(fees);
  assert.equal(rows[0].status, "paid");
  assert.equal(rows[0].remaining, 0);
  assert.equal(rows[1].status, "partial");
  assert.equal(rows[1].remaining, 150);
  assert.equal(computeAdditionalRemaining(fees), 150);

  assert.deepEqual(computeBusSummary({ enrolled: true, netFee: 1000, paidAmount: 400 }), {
    busFee: 1000,
    busPaid: 400,
    busRemaining: 600,
  });
  assert.deepEqual(computeBusSummary({ enrolled: false, netFee: 1000 }), {
    busFee: 0,
    busPaid: 0,
    busRemaining: 0,
  });

  assert.equal(computeTripsRemaining([{ fee: 150, paidAmount: 50 }, { fee: 100, paidAmount: 100 }]), 100);

  assert.equal(filterActiveDiscounts([{ isActive: true }, { isActive: false }]).length, 1);
  assert.deepEqual(
    filterAvailableInstallmentPlans(
      [{ _id: "p1", isActive: true }, { _id: "p2", isActive: false }, { _id: "p3" }],
      "p1"
    ).map((p) => p._id),
    ["p3"]
  );
});
