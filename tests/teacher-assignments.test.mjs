import test from "node:test";
import assert from "node:assert/strict";

import {
  computeAssignmentStatistics,
  computeProjectedTeacherCapacity,
  deriveFallbackTermsFromOfferings,
  filterAssignmentsBySearch,
  filterAssignmentsByTerm,
  findDuplicateAssignment,
  getImportStatusMeta,
  normalizeAssignmentRows,
  normalizeClasses,
  normalizeOfferings,
  normalizeTeachers,
  normalizeTerms,
  pickSelectedTermId,
} from "../src/pages/Users/Teachers/assignments.logic.js";

test("normalizers for teachers, offerings, terms, and classes extract ids, labels, and sort order", () => {
  const teachers = normalizeTeachers([
    { _id: "t1", firstName: "أمل", familyName: "سعد" },
    { _id: "t2", fullName: "سارة محمد" },
    null,
  ]);
  assert.deepEqual(
    teachers.map((t) => [t.id, t.name]),
    [
      ["t1", "أمل سعد"],
      ["t2", "سارة محمد"],
    ]
  );

  const offerings = normalizeOfferings([
    {
      _id: "o1",
      subjectId: { _id: "s1", name: "الرياضيات" },
      gradeLevelId: { _id: "g1", name: "الأول" },
      termId: { _id: "term-1", name: "الأول" },
      periodsPerWeek: 5,
    },
  ]);
  assert.equal(offerings[0].label, "الرياضيات — الأول");
  assert.equal(offerings[0].periodsPerWeek, 5);

  const terms = normalizeTerms([
    { _id: "term-2", name: "الثاني", order: 2, status: "active" },
    { _id: "term-1", name: "الأول", order: 1 },
  ]);
  assert.deepEqual(
    terms.map((t) => t.id),
    ["term-1", "term-2"]
  );
  assert.equal(pickSelectedTermId(terms, ""), "term-2");
  assert.equal(pickSelectedTermId(terms, "term-1"), "term-1");

  const fallbackTerms = deriveFallbackTermsFromOfferings(offerings);
  assert.equal(fallbackTerms.length, 1);
  assert.equal(fallbackTerms[0].id, "term-1");

  const classes = normalizeClasses([
    { _id: "c1", name: "أول أ", roomNumber: "101", gradeLevelId: "g1", academicYearId: "y1" },
  ]);
  assert.equal(classes[0].name, "أول أ — 101");
});

test("normalizeAssignmentRows, term/search filtering, and statistics work consistently", () => {
  const offeringMap = new Map([
    ["o1", { id: "o1", termId: "term-1", subjectName: "الرياضيات", gradeName: "الأول" }],
  ]);

  const rows = normalizeAssignmentRows(
    [
      {
        _id: "a1",
        teacherId: { _id: "t1", name: "أمل" },
        subjectOfferingId: "o1",
        classId: { _id: "c1", name: "1/أ" },
      },
      {
        _id: "a2",
        teacherId: { _id: "t1", name: "أمل" },
        subjectOfferingId: "o1",
      },
    ],
    offeringMap
  );

  const byTerm = filterAssignmentsByTerm(rows, "term-1");
  assert.equal(byTerm.length, 2);
  assert.equal(byTerm[1].className, "كل الفصول");

  assert.equal(filterAssignmentsBySearch(byTerm, "1/أ").length, 1);
  assert.deepEqual(computeAssignmentStatistics(byTerm), {
    assignments: 2,
    teachers: 1,
    classSpecific: 1,
  });
});

test("findDuplicateAssignment catches exact, general-covers-class, and class-overlaps-general collisions", () => {
  const existing = [
    { id: "a1", teacherId: "t1", offeringId: "o1", classId: "c1" },
    { id: "a2", teacherId: "t2", offeringId: "o1", classId: "" },
  ];

  // Selecting "all classes" overlaps existing class-specific assignment
  assert.equal(
    findDuplicateAssignment(existing, { teacherId: "t1", subjectOfferingId: "o1", classId: "" })?.id,
    "a1"
  );
  // Existing general assignment covers specific class
  assert.equal(
    findDuplicateAssignment(existing, { teacherId: "t2", subjectOfferingId: "o1", classId: "c2" })?.id,
    "a2"
  );
  // Different class for t1 is allowed
  assert.equal(
    findDuplicateAssignment(existing, { teacherId: "t1", subjectOfferingId: "o1", classId: "c2" }),
    null
  );
});

test("computeProjectedTeacherCapacity scales by class count for general assignments and getImportStatusMeta maps labels", () => {
  const payload = {
    slotsPerWeek: 24,
    teachers: [{ teacherId: "t1", load: 16, capacity: 24 }],
  };

  const singleClass = computeProjectedTeacherCapacity(payload, {
    teacherId: "t1",
    selectedOffering: { periodsPerWeek: 4 },
    classId: "c1",
    availableClassCount: 3,
  });
  assert.deepEqual(singleClass, {
    currentLoad: 16,
    addedLoad: 4,
    projectedLoad: 20,
    capacity: 24,
  });

  const allClasses = computeProjectedTeacherCapacity(payload, {
    teacherId: "t1",
    selectedOffering: { periodsPerWeek: 4 },
    classId: "",
    availableClassCount: 3,
  });
  assert.deepEqual(allClasses, {
    currentLoad: 16,
    addedLoad: 12,
    projectedLoad: 28,
    capacity: 24,
  });

  assert.equal(getImportStatusMeta("assigned").label, "سيتم الإسناد");
  assert.equal(getImportStatusMeta("skipped").label, "موجود مسبقًا");
  assert.equal(getImportStatusMeta("error").label, "خطأ");
});
