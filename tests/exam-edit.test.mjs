import test from "node:test";
import assert from "node:assert/strict";

import {
  buildExamInitialFormValues,
  buildSubjectOptionsFromOfferings,
  criteriaMatchesSelection,
  filterClassOptionsForGrade,
  findDirectAcademicYearId,
  findMatchingOffering,
  hasInvalidExamQuestions,
  localizeFieldError,
  normalizeQuestion,
  validateExamDates,
} from "../src/pages/School/Exams/examEdit.logic.js";

test("criteriaMatchesSelection supports both new subjectId+academicYearId and legacy subjectOffering shapes", () => {
  const newShape = { subjectId: "sub-1", academicYearId: "yr-1" };
  assert.equal(
    criteriaMatchesSelection(newShape, {
      subjectId: "sub-1",
      academicYearId: "yr-1",
      termId: "t-1",
      gradeLevelId: "g-1",
      yearTermIds: new Set(["t-1"]),
    }),
    true
  );
  assert.equal(
    criteriaMatchesSelection(newShape, {
      subjectId: "sub-1",
      academicYearId: "yr-2",
      termId: "t-1",
      gradeLevelId: "g-1",
      yearTermIds: new Set(["t-1"]),
    }),
    false
  );

  const legacyShape = {
    subjectOffering: { subjectId: "sub-1", termId: "t-1", gradeLevelId: "g-1" },
  };
  assert.equal(
    criteriaMatchesSelection(legacyShape, {
      subjectId: "sub-1",
      academicYearId: "yr-1",
      termId: "t-1",
      gradeLevelId: "g-1",
      yearTermIds: new Set(["t-1"]),
    }),
    true
  );
  assert.equal(
    criteriaMatchesSelection(legacyShape, {
      subjectId: "sub-1",
      academicYearId: "yr-1",
      termId: "t-2",
      gradeLevelId: "g-1",
      yearTermIds: new Set(["t-1"]),
    }),
    false
  );
});

test("normalizeQuestion pads mcq options to 4, sets true_false defaults, and clears essay options", () => {
  const mcq = normalizeQuestion({ question: "س1", type: "mcq", options: ["أ", "ب"], correctAnswer: "أ" });
  assert.deepEqual(mcq.options, ["أ", "ب", "", ""]);

  const tf = normalizeQuestion({ question: "س2", type: "true_false", correctAnswer: "صح" });
  assert.deepEqual(tf.options, ["صح", "خطأ"]);

  const essay = normalizeQuestion({ question: "س3", type: "essay", modelAnswer: "إجابة" });
  assert.deepEqual(essay.options, []);
  assert.equal(essay.modelAnswer, "إجابة");
});

test("buildExamInitialFormValues and findDirectAcademicYearId extract nested offering fields and dates", () => {
  const mongoYear = "507f1f77bcf86cd799439011";
  const exam = {
    academicYearId: mongoYear,
    subjectOfferingId: "off-1",
    subjectOffering: {
      _id: "off-1",
      termId: "t-1",
      gradeLevelId: "g-1",
      subjectId: "sub-1",
    },
    classIds: [{ _id: "c-1" }, "c-2"],
    examType: "midterm",
    startDate: "2026-10-01T08:00:00.000Z",
    endDate: "2026-10-02T10:00:00.000Z",
    duration: 45,
    questions: [{ question: "س", type: "essay" }],
  };

  assert.equal(findDirectAcademicYearId(exam), mongoYear);
  assert.equal(findDirectAcademicYearId({ academicYearId: "2026-2027" }), "");

  const values = buildExamInitialFormValues(exam, mongoYear);
  assert.equal(values.termId, "t-1");
  assert.equal(values.gradeLevelId, "g-1");
  assert.equal(values.subjectId, "sub-1");
  assert.equal(values.subjectOfferingId, "off-1");
  assert.equal(values.startDate, "2026-10-01");
  assert.equal(values.endDate, "2026-10-02");
  assert.deepEqual(values.classIds, ["c-1", "c-2"]);
});

test("offerings mapping, class filtering, date validation, question validation, and error localization work", () => {
  const offerings = [
    { _id: "off-1", subjectId: { _id: "s1", name: "رياضيات", code: "M1" }, gradeLevelId: "g1", termId: "t1" },
    { _id: "off-2", subjectId: { _id: "s1", name: "رياضيات", code: "M1" }, gradeLevelId: "g1", termId: "t2" },
  ];

  assert.deepEqual(buildSubjectOptionsFromOfferings(offerings), [
    { id: "s1", name: "رياضيات - M1" },
  ]);
  assert.equal(
    findMatchingOffering(offerings, { subjectId: "s1", gradeLevelId: "g1", termId: "t2" })?._id,
    "off-2"
  );

  const classes = filterClassOptionsForGrade(
    [
      { _id: "c1", roomNumber: "101", gradeLevelId: { _id: "g1", name: "أول" } },
      { _id: "c2", roomNumber: "201", gradeLevelId: { _id: "g2", name: "ثاني" } },
    ],
    "g1"
  );
  assert.deepEqual(classes, [{ id: "c1", name: "أول - 101", gradeLevelId: "g1" }]);

  assert.equal(validateExamDates("2026-10-01", "2026-10-02"), true);
  assert.equal(validateExamDates("2026-10-03", "2026-10-02"), false);

  assert.equal(
    hasInvalidExamQuestions([
      { question: "س1", type: "mcq", options: ["أ", "ب"], correctAnswer: "أ" },
      { question: "س2", type: "essay", options: [], correctAnswer: "" },
    ]),
    false
  );
  assert.equal(
    hasInvalidExamQuestions([
      { question: "س1", type: "mcq", options: ["أ", "ب"], correctAnswer: "ج" },
    ]),
    true
  );

  assert.equal(localizeFieldError("This Field Is Required"), "هذا الحقل مطلوب");
  assert.equal(localizeFieldError("خطأ آخر"), "خطأ آخر");
});
