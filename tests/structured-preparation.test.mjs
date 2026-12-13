import test from "node:test";
import assert from "node:assert/strict";

import {
  EMPTY_FORM,
  addWeeks,
  assignmentCount,
  dateOnlyToIso,
  formatWeekRange,
  getReferenceLists,
  getStatus,
  getStructuredForm,
  groupResources,
  isOtherChoice,
  isStructuredPreparationComplete,
  makeChangedPayload,
  makePayload,
  matchesPreparationContext,
  snapshot,
  startOfWeek,
  validatePreparationForm,
} from "../src/pages/School/Preparation/structuredPreparation.logic.js";

test("startOfWeek aligns any date to Saturday, addWeeks shifts by 7-day steps, formatWeekRange formats Arabic span", () => {
  // 2026-09-26 is Saturday; 2026-10-01 is Thursday in that same week
  assert.equal(startOfWeek("2026-09-26"), "2026-09-26");
  assert.equal(startOfWeek("2026-10-01"), "2026-09-26");
  assert.equal(startOfWeek("2026-10-02"), "2026-09-26");
  assert.equal(startOfWeek("2026-10-03"), "2026-10-03");
  assert.equal(startOfWeek("invalid"), "");

  assert.equal(addWeeks("2026-09-26", 1), "2026-10-03");
  assert.equal(addWeeks("2026-09-26", -1), "2026-09-19");
  assert.equal(formatWeekRange("2026-09-26"), "26 سبتمبر – 2 أكتوبر");
  assert.equal(formatWeekRange(""), "");
});

test("groupResources buckets resources by backend type and normalizes fields", () => {
  const grouped = groupResources([
    { _id: "r1", type: "enrichment", title: "فيديو إثرائي" },
    { _id: "r2", type: "homework", title: "واجب 1", startAt: "2026-09-27T00:00:00Z", dueAt: "2026-09-30T23:59:59Z" },
    { _id: "r3", type: "quiz", examId: "e1", examTitle: "اختبار قصير" },
    { _id: "r4", type: "activity", projectId: "p1", name: "مشروع" },
    { _id: "r5", type: "unknown", title: "ignored" },
  ]);

  assert.equal(grouped.enrichments.length, 1);
  assert.equal(grouped.homeworks[0].startDate, "2026-09-27");
  assert.equal(grouped.homeworks[0].endDate, "2026-09-30");
  assert.equal(grouped.exams[0].examId, "e1");
  assert.equal(grouped.exams[0].title, "اختبار قصير");
  assert.equal(grouped.activities[0].projectId, "p1");
});

test("getStructuredForm normalizes preparation entities including legacy field names", () => {
  const form = getStructuredForm({
    lectureId: { _id: "lec-1" },
    lessonId: { _id: "les-1", unitId: "u-1", title: "الدرس الأول" },
    warmUp: "تمهيد",
    lessonVocabulary: "مفردة",
    objectives: [{ text: "هدف 1" }, "هدف 2"],
    digitalContents: [{ libraryItemId: "lib-1" }],
    teachingStrategies: [{ value: "discussion" }],
    strategiesOther: "أسلوب آخر",
    teachingAids: ["board"],
    closure: "ملخص",
    resources: [{ _id: "r1", type: "homework", title: "واجب" }],
    teacherInstructions: "تعليمات",
  });

  assert.equal(form.lecture, "lec-1");
  assert.equal(form.unitId, "u-1");
  assert.equal(form.lessonId, "les-1");
  assert.equal(form.lessonTitle, "الدرس الأول");
  assert.equal(form.warmup, "تمهيد");
  assert.equal(form.vocabulary, "مفردة");
  assert.deepEqual(form.objectives, ["هدف 1", "هدف 2"]);
  assert.deepEqual(form.digitalContentIds, ["lib-1"]);
  assert.deepEqual(form.teachingStrategies, ["discussion"]);
  assert.equal(form.otherTeachingStrategy, "أسلوب آخر");
  assert.deepEqual(form.educationalAids, ["board"]);
  assert.equal(form.lessonClosing, "ملخص");
  assert.equal(form.homeworks.length, 1);
  assert.equal(form.teacherInstructions, "تعليمات");
});

test("makePayload merges otherEducationalAid when 'أخرى' or 'other' is selected and makeChangedPayload diffs against snapshot", () => {
  const baseForm = {
    ...EMPTY_FORM,
    lecture: "lec-1",
    lessonId: "les-1",
    warmup: "قديم",
    objectives: ["هدف 1", "  "],
    digitalContentIds: ["lib-1"],
    educationalAids: ["board", "أخرى"],
    otherEducationalAid: "مجسم ثلاثي الأبعاد",
  };

  const payload = makePayload(baseForm);
  assert.deepEqual(payload.objectives, ["هدف 1"]);
  assert.deepEqual(payload.teachingAids, ["board", "أخرى", "مجسم ثلاثي الأبعاد"]);
  assert.equal(payload.lessonId, "les-1");

  const prevSnap = snapshot(baseForm);
  const editedForm = { ...baseForm, warmup: "جديد" };
  const diff = makeChangedPayload(editedForm, prevSnap);
  assert.deepEqual(diff, { warmUp: "جديد" });

  assert.deepEqual(makeChangedPayload(baseForm, prevSnap), {});
});

test("isStructuredPreparationComplete and validatePreparationForm check all 4 required criteria", () => {
  assert.equal(isStructuredPreparationComplete(EMPTY_FORM), false);
  const errors = validatePreparationForm(EMPTY_FORM);
  assert.equal(errors.length, 4);
  assert.deepEqual(
    errors.map((e) => e.target),
    ["lesson-section", "objectives-section", "digital-content-section", "assignments-section"]
  );

  const completeForm = {
    ...EMPTY_FORM,
    lessonId: "les-1",
    objectives: ["هدف"],
    digitalContentIds: ["lib-1"],
    homeworks: [{ id: "hw-1", title: "واجب" }],
  };
  assert.equal(assignmentCount(completeForm), 1);
  assert.equal(isStructuredPreparationComplete(completeForm), true);
  assert.deepEqual(validatePreparationForm(completeForm), []);
});

test("getStatus, isOtherChoice, getReferenceLists, dateOnlyToIso, and matchesPreparationContext behave as expected", () => {
  assert.equal(getStatus({ reviewStatus: "pending_review" }), "pending");
  assert.equal(getStatus({ status: "submitted" }), "pending");
  assert.equal(getStatus({ status: "approved" }), "approved");
  assert.equal(getStatus({ status: "unknown" }), "draft");

  assert.equal(isOtherChoice({ value: "other" }), true);
  assert.equal(isOtherChoice({ label: "أخرى" }), true);
  assert.equal(isOtherChoice({ value: "board" }), false);

  const refs = getReferenceLists({
    data: {
      teachingStrategies: ["العصف الذهني"],
      teachingAids: [{ id: "vid", name: "فيديو" }],
    },
  });
  assert.equal(refs.strategies[0].label, "العصف الذهني");
  assert.equal(refs.aids[0].id, "vid");

  assert.equal(dateOnlyToIso("2026-09-26"), "2026-09-26T00:00:00.000Z");
  assert.equal(dateOnlyToIso("2026-09-26", true), "2026-09-26T23:59:59.999Z");
  assert.equal(dateOnlyToIso(""), "");

  const lecture = { classId: { _id: "cls-1" } };
  assert.equal(
    matchesPreparationContext(
      { subjectOfferingId: "off-1", classIds: ["cls-1", "cls-2"] },
      { subjectOfferingId: "off-1", lecture }
    ),
    true
  );
  assert.equal(
    matchesPreparationContext(
      { subjectOfferingId: "off-2", classIds: ["cls-1"] },
      { subjectOfferingId: "off-1", lecture }
    ),
    false
  );
  assert.equal(
    matchesPreparationContext(
      { subjectOfferingId: "off-1", classIds: ["cls-3"] },
      { subjectOfferingId: "off-1", lecture }
    ),
    false
  );
});
