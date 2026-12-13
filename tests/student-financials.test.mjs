import test from "node:test";
import assert from "node:assert/strict";

import {
  STUDENT_FINANCIAL_COLORS,
  FEE_STATUS_LABELS,
  INSTALLMENT_TABLE_COLUMNS,
  normalizeStatus,
  getStatusTheme,
  computeFeeTotals,
  getTripRemaining,
  normalizeId,
  getDirectAcademicYearName,
  resolveAcademicYearLabel,
  sortInstallments,
} from "../src/pages/Student/Financials/studentFinancials.logic.js";

test("getStatusTheme preserves default (MyBus/MyTrips) and record (MyRecord) colour mapping", () => {
  assert.deepEqual(getStatusTheme("PAID"), {
    color: STUDENT_FINANCIAL_COLORS.green,
    background: STUDENT_FINANCIAL_COLORS.greenLight,
  });
  assert.deepEqual(getStatusTheme("partial"), {
    color: STUDENT_FINANCIAL_COLORS.gold,
    background: STUDENT_FINANCIAL_COLORS.goldLight,
  });
  assert.deepEqual(getStatusTheme("pending"), {
    color: STUDENT_FINANCIAL_COLORS.gold,
    background: STUDENT_FINANCIAL_COLORS.goldLight,
  });
  assert.deepEqual(getStatusTheme("overdue"), {
    color: STUDENT_FINANCIAL_COLORS.red,
    background: STUDENT_FINANCIAL_COLORS.redLight,
  });
  assert.deepEqual(getStatusTheme("unpaid"), {
    color: STUDENT_FINANCIAL_COLORS.blue,
    background: STUDENT_FINANCIAL_COLORS.blueLight,
  });

  // Record variant falls back to red for unpaid/pending/overdue
  assert.deepEqual(getStatusTheme("paid", "record"), {
    color: STUDENT_FINANCIAL_COLORS.green,
    background: STUDENT_FINANCIAL_COLORS.greenLight,
  });
  assert.deepEqual(getStatusTheme("partial", "record"), {
    color: STUDENT_FINANCIAL_COLORS.gold,
    background: STUDENT_FINANCIAL_COLORS.goldLight,
  });
  assert.deepEqual(getStatusTheme("pending", "record"), {
    color: STUDENT_FINANCIAL_COLORS.red,
    background: STUDENT_FINANCIAL_COLORS.redLight,
  });
  assert.deepEqual(getStatusTheme(undefined, "record"), {
    color: STUDENT_FINANCIAL_COLORS.red,
    background: STUDENT_FINANCIAL_COLORS.redLight,
  });

  assert.equal(normalizeStatus("  PARTIAL "), "partial");
  assert.equal(normalizeStatus(null), "unpaid");
  assert.equal(FEE_STATUS_LABELS.partial, "مدفوعة جزئيًا");
  assert.deepEqual(INSTALLMENT_TABLE_COLUMNS, [
    "القسط",
    "المبلغ",
    "المدفوع",
    "الاستحقاق",
    "الحالة",
  ]);
});

test("computeFeeTotals and getTripRemaining handle discounts, overpayment, and explicit remaining", () => {
  assert.deepEqual(
    computeFeeTotals({ fee: 5000, totalPaid: 1500 }),
    { fee: 5000, totalPaid: 1500, remaining: 3500 }
  );

  assert.deepEqual(
    computeFeeTotals({ fee: 5000, discount: 500, netFee: 4500, totalPaid: 2000 }),
    { fee: 4500, totalPaid: 2000, remaining: 2500 }
  );

  // Overpaid clamps remaining at 0
  assert.deepEqual(
    computeFeeTotals({ fee: 1000, totalPaid: 1200 }),
    { fee: 1000, totalPaid: 1200, remaining: 0 }
  );

  assert.deepEqual(
    computeFeeTotals(null),
    { fee: 0, totalPaid: 0, remaining: 0 }
  );

  // Explicit remaining takes precedence (including 0)
  assert.equal(getTripRemaining({ remaining: 0, fee: 800, totalPaid: 100 }), 0);
  assert.equal(getTripRemaining({ remaining: "350" }), 350);
  assert.equal(getTripRemaining({ remaining: "not-a-number" }), 0);
  assert.equal(
    getTripRemaining({ fee: 1000, discount: 100, netFee: 900, totalPaid: 400 }),
    500
  );
});

test("academic year helpers normalize ids and resolve direct or fallback labels", () => {
  assert.equal(normalizeId(null), "");
  assert.equal(normalizeId("  yr-1 "), "yr-1");
  assert.equal(normalizeId({ _id: " 66a " }), "66a");
  assert.equal(normalizeId({ id: "77b" }), "77b");

  assert.equal(
    getDirectAcademicYearName({ academicYearId: { name: "2026-2027" } }),
    "2026-2027"
  );
  assert.equal(
    getDirectAcademicYearName({ academicYear: { title: "العام الأول" } }),
    "العام الأول"
  );
  assert.equal(
    getDirectAcademicYearName({ academicYear: "2025/2026" }),
    "2025/2026"
  );
  assert.equal(getDirectAcademicYearName({ academicYearId: "raw-id" }), "");

  assert.equal(
    resolveAcademicYearLabel({ academicYearId: { name: "2026" } }, "id-1", () => "fallback"),
    "2026"
  );
  assert.equal(resolveAcademicYearLabel({}, "", () => "anything"), "غير محددة");
  assert.equal(
    resolveAcademicYearLabel({}, "id-1", () => "2026-2027"),
    "2026-2027"
  );
  assert.equal(resolveAcademicYearLabel({}, "id-1", () => "—"), "غير محددة");
  assert.equal(resolveAcademicYearLabel({}, "id-1", () => "id-1"), "غير محددة");
});

test("sortInstallments orders numbered items first, then by dueDate without mutating input", () => {
  const input = [
    { _id: "no-num-late", dueDate: "2026-06-01" },
    { _id: "n2", installmentNumber: 2, dueDate: "2026-04-01" },
    { _id: "no-num-early", dueDate: "2026-01-15" },
    { _id: "n1", installmentNumber: 1, dueDate: "2026-05-01" },
    { _id: "n2-earlier", installmentNumber: 2, dueDate: "2026-03-01" },
  ];

  const sorted = sortInstallments(input);
  assert.deepEqual(
    sorted.map((x) => x._id),
    ["n1", "n2-earlier", "n2", "no-num-early", "no-num-late"]
  );
  // Original array untouched
  assert.equal(input[0]._id, "no-num-late");
  assert.deepEqual(sortInstallments(null), []);
});
