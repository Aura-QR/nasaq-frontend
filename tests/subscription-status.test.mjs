/* eslint-env node */
import test from "node:test";
import assert from "node:assert/strict";

import {
  END_DATE_QUICK_PRESETS,
  calculateQuickEndDate,
  formatGregorianDate,
  getExpiringSoonLabel,
  getSubscriptionHistoryActionLabel,
  getSubscriptionStatusColor,
  getSubscriptionStatusLabel,
  getSubscriptionStatusMeta,
  getWhatsAppUrl,
  isBlockedSchoolCode,
  isEndDateInPast,
  isExpiringSoon,
  normalizeWhatsAppNumber,
  shouldShowSchoolExpiryBanner,
} from "../src/utils/platform/subscriptionStatus.js";

test("subscription status labels and colours match spec for all known statuses", () => {
  const expected = {
    pending: { label: "طلب جديد", color: "#d3a44f" },
    trialing: { label: "تجربة", color: "#2563eb" },
    active: { label: "مفعّلة", color: "#29734a" },
    expired: { label: "منتهية", color: "#64748b" },
    suspended: { label: "موقوفة", color: "#c94f4f" },
    rejected: { label: "مرفوضة", color: "#374151" },
  };

  for (const [status, exp] of Object.entries(expected)) {
    assert.equal(getSubscriptionStatusLabel(status), exp.label);
    assert.equal(getSubscriptionStatusLabel(status.toUpperCase()), exp.label);
    assert.equal(getSubscriptionStatusColor(status), exp.color);
  }
});

test("subscription status helper falls back to raw value and grey for unknown statuses", () => {
  const unknown = getSubscriptionStatusMeta("past_due");
  assert.equal(unknown.label, "past_due");
  assert.equal(unknown.color, "#64748b");

  const custom = getSubscriptionStatusMeta("custom_state");
  assert.equal(custom.label, "custom_state");
  assert.equal(custom.color, "#64748b");

  const empty = getSubscriptionStatusMeta(null);
  assert.equal(empty.label, "");
  assert.equal(empty.color, "#64748b");
});

test("isExpiringSoon shows tag only for trialing/active within 30 days", () => {
  assert.equal(isExpiringSoon("active", 30), true);
  assert.equal(isExpiringSoon("trialing", 0), true);
  assert.equal(isExpiringSoon("active", 31), false);
  assert.equal(isExpiringSoon("active", null), false);
  assert.equal(isExpiringSoon("expired", 5), false);
  assert.equal(isExpiringSoon("pending", 5), false);
  assert.equal(isExpiringSoon("suspended", 5), false);
  assert.equal(getExpiringSoonLabel(12), "تنتهي خلال 12 يومًا");
});

test("WhatsApp number normaliser handles local, international, and bare Saudi mobile formats", () => {
  assert.equal(normalizeWhatsAppNumber("0551234567"), "966551234567");
  assert.equal(normalizeWhatsAppNumber("+966551234567"), "966551234567");
  assert.equal(normalizeWhatsAppNumber("551234567"), "966551234567");
  assert.equal(normalizeWhatsAppNumber("00966 55-123-4567"), "966551234567");
  assert.equal(normalizeWhatsAppNumber("+201012345678"), "201012345678");
  assert.equal(normalizeWhatsAppNumber(""), "");
  assert.equal(getWhatsAppUrl("0551234567"), "https://wa.me/966551234567");
  assert.equal(getWhatsAppUrl("—"), "");
});

test("end-date quick buttons calculate from future currentEndsAt on renewal", () => {
  const today = new Date("2026-12-16T10:00:00+03:00");
  const futureEnd = "2027-01-15T23:59:59.999+03:00";

  assert.equal(
    calculateQuickEndDate({ preset: "two_weeks", currentEndsAt: futureEnd, isRenewal: true, today }),
    "2027-01-29"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "one_month", currentEndsAt: futureEnd, isRenewal: true, today }),
    "2027-02-15"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "three_months", currentEndsAt: futureEnd, isRenewal: true, today }),
    "2027-04-15"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "semester", currentEndsAt: futureEnd, isRenewal: true, today }),
    "2027-05-15"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "one_year", currentEndsAt: futureEnd, isRenewal: true, today }),
    "2028-01-15"
  );
});

test("end-date quick buttons fall back to today when renewing an expired or null subscription, or approving", () => {
  const today = new Date("2026-12-16T10:00:00+03:00");
  const pastEnd = "2026-11-01T23:59:59.999+03:00";

  assert.equal(
    calculateQuickEndDate({ preset: "two_weeks", currentEndsAt: pastEnd, isRenewal: true, today }),
    "2026-12-30"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "one_month", currentEndsAt: null, isRenewal: true, today }),
    "2027-01-16"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "semester", currentEndsAt: "2027-06-01", isRenewal: false, today }),
    "2027-04-16"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "one_year", currentEndsAt: pastEnd, isRenewal: true, today }),
    "2027-12-16"
  );
  assert.equal(END_DATE_QUICK_PRESETS.length, 5);
});

test("end-date quick buttons clamp month-end dates without overflowing into next month", () => {
  const today = new Date("2027-01-31T10:00:00+03:00");

  assert.equal(
    calculateQuickEndDate({ preset: "one_month", isRenewal: false, today }),
    "2027-02-28"
  );
  assert.equal(
    calculateQuickEndDate({ preset: "one_month", currentEndsAt: "2028-01-31", isRenewal: true, today }),
    "2028-02-29"
  );
});

test("blocked codes, expiry banner threshold, history labels, and Gregorian date format work accurately", () => {
  assert.equal(isBlockedSchoolCode("SCHOOL_PENDING"), true);
  assert.equal(isBlockedSchoolCode("SCHOOL_EXPIRED"), true);
  assert.equal(isBlockedSchoolCode("SCHOOL_SUSPENDED"), true);
  assert.equal(isBlockedSchoolCode("SCHOOL_REJECTED"), true);
  assert.equal(isBlockedSchoolCode("FORBIDDEN"), false);

  assert.equal(shouldShowSchoolExpiryBanner(0), true);
  assert.equal(shouldShowSchoolExpiryBanner(14), true);
  assert.equal(shouldShowSchoolExpiryBanner(15), false);
  assert.equal(shouldShowSchoolExpiryBanner(-1), false);
  assert.equal(shouldShowSchoolExpiryBanner(null), false);

  const now = new Date("2026-12-16T10:00:00+03:00");
  assert.equal(isEndDateInPast("2026-12-15", now), true);
  assert.equal(isEndDateInPast("2026-12-16", now), false);
  assert.equal(isEndDateInPast(null, now), false);

  assert.equal(getSubscriptionHistoryActionLabel("registered"), "قُدّم الطلب");
  assert.equal(getSubscriptionHistoryActionLabel("approved"), "تم القبول");
  assert.equal(getSubscriptionHistoryActionLabel("rejected"), "رُفض");
  assert.equal(getSubscriptionHistoryActionLabel("renewed"), "تم التجديد");
  assert.equal(getSubscriptionHistoryActionLabel("suspended"), "أُوقفت");
  assert.equal(getSubscriptionHistoryActionLabel("reactivated"), "أُعيد تفعيلها");
  assert.equal(getSubscriptionHistoryActionLabel("expired"), "انتهى الاشتراك");
  assert.equal(getSubscriptionHistoryActionLabel("edited"), "تعديل");

  assert.equal(formatGregorianDate("2026-12-16T23:59:59.999+03:00"), "16/12/2026");
  assert.equal(formatGregorianDate(null, "بدون تاريخ"), "بدون تاريخ");
});
