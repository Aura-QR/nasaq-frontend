import test from "node:test";
import assert from "node:assert/strict";

import {
  buildDraftMapsFromOfferings,
  calculateWeeklyCapacityForStage,
  computeChangedPlanEntries,
  computeGradeCapacityStatus,
  computeGradePlanTotals,
  computeOfferingStatistics,
  filterVisibleOfferings,
  findSourceAcademicYear,
  hasInvalidPlanValues,
  isDuplicateOfferingMessage,
  normalizeOfferings,
  resolveImportRowStatusMeta,
} from "../src/pages/SubjectOfferings/subjectOfferings.logic.js";

test("calculateWeeklyCapacityForStage scales stage periods proportionally on short working days", () => {
  const schoolSettings = {
    periodsPerDay: 8,
    workSchedule: [
      { isWorkingDay: true, periodsPerDay: 8 },
      { isWorkingDay: true, periodsPerDay: 8 },
      { isWorkingDay: true, periodsPerDay: 8 },
      { isWorkingDay: true, periodsPerDay: 8 },
      { isWorkingDay: true, periodsPerDay: 4 },
      { isWorkingDay: false, periodsPerDay: 0 },
    ],
  };

  assert.equal(
    calculateWeeklyCapacityForStage({ stage: { periodsPerDay: 6 }, schoolSettings }),
    27
  );
  assert.equal(
    calculateWeeklyCapacityForStage({ stage: { periodsPerDay: null }, schoolSettings }),
    36
  );
  assert.equal(
    calculateWeeklyCapacityForStage({ stage: {}, schoolSettings: { workSchedule: [] } }),
    null
  );
});

test("normalizeOfferings, filterVisibleOfferings, and statistics handle populated and id-ref entries", () => {
  const subjectMap = new Map([
    ["s2", { _id: "s2", subjectName: "رياضيات", subjectCode: "MATH", assessmentType: "final_exam" }],
  ]);
  const gradeMap = new Map([["g1", { _id: "g1", name: "الأول" }]]);
  const termMap = new Map([["t1", { _id: "t1", name: "الأول" }]]);

  const normalized = normalizeOfferings(
    [
      {
        _id: "o1",
        subjectId: { _id: "s1", name: "لغتي", code: "ARB", isActivity: false },
        gradeLevelId: "g1",
        termId: "t1",
        periodsPerWeek: 6,
        slotPreference: "early",
        assessmentType: "continuous",
      },
      {
        _id: "o2",
        subjectId: "s2",
        gradeLevelId: { _id: "g2", name: "الثاني" },
        termId: "t1",
        periodsPerWeek: 5,
      },
    ],
    { subjectMap, gradeMap, termMap }
  );

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].subjectLabel, "لغتي - ARB");
  assert.equal(normalized[1].subjectLabel, "رياضيات - MATH");
  assert.equal(normalized[1].slotPreference, "any");

  assert.equal(
    filterVisibleOfferings(normalized, { selectedGradeId: "g1", search: "" }).length,
    1
  );
  assert.equal(
    filterVisibleOfferings(normalized, { selectedGradeId: "", search: "math" }).length,
    1
  );
  assert.deepEqual(computeOfferingStatistics(normalized), {
    total: 2,
    subjects: 2,
    grades: 2,
  });
});

test("computeChangedPlanEntries includes assessmentType only when changed and validates bounds", () => {
  const normalized = normalizeOfferings([
    {
      _id: "o1",
      subjectId: { _id: "s1", name: "عربي" },
      gradeLevelId: { _id: "g1", name: "الأول" },
      termId: { _id: "t1", name: "الترم 1" },
      periodsPerWeek: 4,
      slotPreference: "any",
      assessmentType: "",
    },
    {
      _id: "o2",
      subjectId: { _id: "s2", name: "علوم" },
      gradeLevelId: { _id: "g1", name: "الأول" },
      termId: { _id: "t1", name: "الترم 1" },
      periodsPerWeek: 3,
      slotPreference: "early",
      assessmentType: "continuous",
    },
  ]);

  const drafts = buildDraftMapsFromOfferings(normalized.map((item) => item.raw));
  drafts.planDraft.o1 = 6;
  drafts.assessmentDraft.o2 = "";

  const changed = computeChangedPlanEntries(normalized, drafts);
  assert.equal(changed.length, 2);
  assert.deepEqual(changed[0], {
    subjectOfferingId: "o1",
    periodsPerWeek: 6,
    slotPreference: "any",
  });
  assert.deepEqual(changed[1], {
    subjectOfferingId: "o2",
    periodsPerWeek: 3,
    slotPreference: "early",
    assessmentType: null,
  });

  assert.equal(hasInvalidPlanValues(normalized, drafts.planDraft), false);
  assert.equal(hasInvalidPlanValues(normalized, { ...drafts.planDraft, o1: 21 }), true);
  assert.equal(hasInvalidPlanValues(normalized, { ...drafts.planDraft, o1: "" }), true);
});

test("grade totals, capacity status, source year lookup, duplicate detection, and import status meta", () => {
  const normalized = normalizeOfferings([
    {
      _id: "o1",
      subjectId: { _id: "s1", name: "عربي" },
      gradeLevelId: { _id: "g1", name: "الأول" },
      termId: { _id: "t1", name: "الترم 1" },
      periodsPerWeek: 10,
    },
    {
      _id: "o2",
      subjectId: { _id: "s2", name: "رياضيات" },
      gradeLevelId: { _id: "g1", name: "الأول" },
      termId: { _id: "t1", name: "الترم 1" },
      periodsPerWeek: 15,
    },
  ]);

  const totals = computeGradePlanTotals(normalized, { o1: 10, o2: 20 });
  assert.deepEqual(totals, [{ gradeLevelId: "g1", gradeLabel: "الأول", total: 30 }]);

  const complete = computeGradeCapacityStatus(totals[0], { capacityByGrade: { g1: 30 } });
  assert.equal(complete.complete, true);
  assert.equal(complete.statusText, "الخطة مكتملة (30 / 30)");

  const excess = computeGradeCapacityStatus(totals[0], { capacityByGrade: { g1: 25 } });
  assert.equal(excess.excess, 5);
  assert.equal(excess.statusText, "تجاوزت السعة بـ 5 حصة");

  const missing = computeGradeCapacityStatus(totals[0], {
    selectedGradeId: "g1",
    slotsPerWeek: 35,
  });
  assert.equal(missing.missing, 5);
  assert.equal(missing.statusText, "متبقي توزيع 5 حصة (30 / 35)");

  assert.equal(
    findSourceAcademicYear(
      [
        { _id: "y2026", label: "2026" },
        { _id: "y2025", label: "2025" },
      ],
      "y2026"
    )?._id,
    "y2025"
  );
  assert.equal(isDuplicateOfferingMessage("Subject offering already exists"), true);
  assert.equal(isDuplicateOfferingMessage("خطأ آخر"), false);
  assert.equal(resolveImportRowStatusMeta("created").label, "سيتم إنشاء عرض");
  assert.equal(resolveImportRowStatusMeta("error").label, "خطأ");
});
