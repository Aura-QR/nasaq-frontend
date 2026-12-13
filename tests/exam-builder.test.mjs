import test from "node:test";
import assert from "node:assert/strict";

import {
  buildLectureClassesMap,
  collectOfferingCandidates,
  computeEnabledExamTypes,
  countCompletedQuestions,
  createQuestion,
  filterAvailableClasses,
  getEnrollmentCount,
  getOfferingLabel,
  mergeEligibleTeacherClasses,
  validateExamBuilderForm,
} from "../src/components/Exams/ExamBuilder/examBuilder.logic.js";

test("createQuestion normalizes mcq, true_false, and essay shapes and counts completed questions", () => {
  const mcq = createQuestion({ question: "2+2؟", options: ["1", "2", "3", "4"], correctAnswer: "4" });
  const tf = createQuestion({ type: "true_false", question: "الشمس نجم", correctAnswer: "صح" });
  const essay = createQuestion({ type: "essay", question: "اشرح" });
  const incomplete = createQuestion({ question: "ناقص" });

  assert.deepEqual(tf.options, ["صح", "خطأ"]);
  assert.deepEqual(essay.options, []);
  assert.equal(mcq.options.length, 4);
  assert.equal(countCompletedQuestions([mcq, tf, essay, incomplete]), 3);
});

test("computeEnabledExamTypes respects ministry assessmentType vs flexible criteria weights", () => {
  const ministryContinuous = computeEnabledExamTypes({
    ministry: true,
    selectedOffering: { assessmentType: "continuous" },
  });
  assert.equal(ministryContinuous.has("quiz"), true);
  assert.equal(ministryContinuous.has("final"), false);

  const ministryFinal = computeEnabledExamTypes({
    ministry: true,
    selectedOffering: { subjectId: { assessmentType: "final_exam" } },
  });
  assert.equal(ministryFinal.has("final"), true);

  const flexible = computeEnabledExamTypes({
    ministry: false,
    selectedCriteria: { quizzes: 10, assignments: 0, activities: 5, final: 40 },
  });
  assert.equal(flexible.has("quiz"), true);
  assert.equal(flexible.has("assignment"), false);
  assert.equal(flexible.has("activity"), true);
  assert.equal(flexible.has("final"), true);
});

test("filterAvailableClasses distinguishes teacher timetable filtering vs school fallbackToAllClasses", () => {
  const classes = [
    { _id: "c1", gradeLevelId: { _id: "g1", name: "أول" }, name: "1/أ" },
    { _id: "c2", gradeLevelId: { _id: "g2", name: "ثاني" }, name: "2/أ" },
  ];
  const lectureClasses = buildLectureClassesMap([
    { subjectOfferingId: "off1", classId: "c1" },
  ]);

  assert.deepEqual(
    filterAvailableClasses({
      classes,
      subjectOfferingId: "off1",
      lectureClasses,
    }).map((c) => c._id),
    ["c1"]
  );
  assert.deepEqual(
    filterAvailableClasses({
      classes,
      subjectOfferingId: "off2",
      lectureClasses,
    }),
    []
  );

  // School variant falls back to all classes when nothing matches
  assert.equal(
    filterAvailableClasses({
      classes,
      selectedOffering: { gradeLevelId: "g99" },
      subjectOfferingId: "off99",
      fallbackToAllClasses: true,
    }).length,
    2
  );
  assert.equal(
    filterAvailableClasses({
      classes,
      selectedOffering: { gradeLevelId: "g99" },
      subjectOfferingId: "off99",
      fallbackToAllClasses: false,
    }).length,
    0
  );
});

test("validateExamBuilderForm handles teacher vs school class errors, makeup edits, and question rules", () => {
  const validQuestion = createQuestion({
    question: "سؤال",
    options: ["أ", "ب", "ج", "د"],
    correctAnswer: "أ",
  });

  const schoolErrors = validateExamBuilderForm({
    isTeacherVariant: false,
    subjectOfferingId: "off1",
    examType: "quiz",
    classIds: [],
    startDate: "2026-12-10",
    endDate: "2026-12-12",
    duration: 30,
    questions: [validQuestion],
  });
  assert.equal(schoolErrors.classIds, "اختر فصلًا واحدًا على الأقل");

  const teacherFinalValid = validateExamBuilderForm({
    isTeacherVariant: true,
    ministry: true,
    subjectOfferingId: "off1",
    examType: "final",
    enabledExamTypes: new Set(["quiz", "final"]),
    classIds: [],
    availableClasses: [{ _id: "c1" }],
    startDate: "2026-12-10",
    endDate: "2026-12-12",
    duration: 45,
    questions: [validQuestion],
  });
  assert.deepEqual(teacherFinalValid, {});

  const makeupValid = validateExamBuilderForm({
    isTeacherVariant: true,
    isMakeupEdit: true,
    startDate: "2026-12-10",
    endDate: "2026-12-12",
    duration: 30,
    questions: [validQuestion],
  });
  assert.deepEqual(makeupValid, {});
});

test("enrollment count, offering candidates, eligible classes merge, and offering label", () => {
  assert.equal(getEnrollmentCount({ data: { pagination: { total: 24 } } }), 24);
  assert.equal(getEnrollmentCount({ data: { students: [{ _id: "1" }, { _id: "2" }] } }), 2);

  const candidates = collectOfferingCandidates([
    { subjectOfferingId: "o1", subjects: [{ offering: { _id: "o2" } }] },
  ]);
  assert.equal(candidates.length, 2);

  const merged = mergeEligibleTeacherClasses({
    myClasses: [{ _id: "c1", name: "أ" }],
    schoolClasses: [
      { _id: "c1", name: "أ", gradeLevelId: "g1", studentsCount: 20 },
      { _id: "c2", name: "ب", gradeLevelId: "g1" },
      { _id: "c3", name: "ج", gradeLevelId: "g2" },
    ],
    assignments: [{ subjectOfferingId: { gradeLevelId: "g1" }, classId: null }],
  });
  assert.deepEqual(
    merged.map((c) => c._id),
    ["c1", "c2"]
  );
  assert.equal(merged[0].studentsCount, 20);

  assert.equal(
    getOfferingLabel(
      {
        subjectId: { subjectName: "علوم", subjectCode: "SCI" },
        gradeLevelId: { name: "رابع" },
        termId: { name: "الترم الأول" },
      },
      0
    ),
    "علوم - SCI • رابع • الترم الأول"
  );
});
