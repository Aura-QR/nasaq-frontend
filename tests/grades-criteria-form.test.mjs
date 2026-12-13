import test from "node:test";
import assert from "node:assert/strict";

import {
  buildOfferingCatalogEntries,
  computeMissingGradesSummary,
  ensureCurrentOfferingInCatalog,
  isDuplicateCriteriaMessage,
  normalizePayload,
  samePayload,
  toForm,
  totalOf,
} from "../src/pages/School/GradesCriteria/gradesCriteriaForm.logic.js";

test("totalOf, toForm, normalizePayload, and samePayload handle defaults and comparisons", () => {
  const form = toForm({
    subjectOfferingId: { _id: "off1" },
    final: 40,
    activities: 10,
    projects: 15,
    projectsCount: 1,
    assignments: 15,
    assignmentsCount: 3,
    quizzes: 20,
    quizzesCount: 2,
  });

  assert.equal(form.subjectOfferingId, "off1");
  assert.equal(form.passingGrade, 50);
  assert.equal(totalOf(form), 100);

  const p1 = normalizePayload(form);
  const p2 = normalizePayload({ ...form, passingGrade: "50" });
  const p3 = normalizePayload({ ...form, quizzes: 10 });
  assert.equal(samePayload(p1, p2), true);
  assert.equal(samePayload(p1, p3), false);
});

test("buildOfferingCatalogEntries deduplicates, resolves references, and sorts when requested", () => {
  const entries = buildOfferingCatalogEntries({
    rawOfferings: [
      { _id: "o2", subjectId: "s2", gradeLevelId: "g2", __termId: "t1" },
      { _id: "o1", subjectId: "s1", gradeLevelId: "g1", __termId: "t1" },
      { _id: "o1", subjectId: "s1", gradeLevelId: "g1", __termId: "t1" },
    ],
    subjects: [
      { _id: "s1", subjectName: "لغتي", subjectCode: "ARB" },
      { _id: "s2", subjectName: "علوم" },
    ],
    grades: [
      { _id: "g1", name: "الأول", order: 1 },
      { _id: "g2", name: "الثاني", order: 2 },
    ],
    terms: [{ _id: "t1", name: "الترم الأول", __academicYearId: "y1" }],
    years: [{ _id: "y1", name: "1447" }],
    sort: true,
  });

  assert.equal(entries.length, 2);
  assert.equal(entries[0].id, "o1");
  assert.equal(entries[0].label, "لغتي - ARB • الأول • الترم الأول • 1447");
  assert.deepEqual(computeMissingGradesSummary(entries), [
    ["الأول", 1],
    ["الثاني", 1],
  ]);
});

test("ensureCurrentOfferingInCatalog prepends missing offering and duplicate detection works", () => {
  const base = [{ id: "o1", label: "عرض 1" }];
  const withFallback = ensureCurrentOfferingInCatalog(base, {
    subjectOfferingId: "507f1f77bcf86cd799439011",
  });
  assert.equal(withFallback.length, 2);
  assert.equal(withFallback[0].id, "507f1f77bcf86cd799439011");
  assert.equal(withFallback[0].label, "عرض المادة 439011");

  const unchanged = ensureCurrentOfferingInCatalog(base, {
    subjectOfferingId: "o1",
  });
  assert.equal(unchanged.length, 1);

  assert.equal(isDuplicateCriteriaMessage("Criteria already exists"), true);
  assert.equal(isDuplicateCriteriaMessage("خطأ غير معروف"), false);
});
