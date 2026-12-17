import test from "node:test";
import assert from "node:assert/strict";

import {
  buildStudentCsvData,
  buildSubjectCsvData,
  buildTeacherCsvData,
  canRoleSetPassword,
  computeStudentStats,
  computeSubjectStats,
  computeTeacherStats,
  decrementPaginationTotal,
  extractEnrollmentItems,
  mapStudents,
  mapSubjects,
  mapTeachers,
} from "../src/components/EntityList/entityList.logic.js";

test("student mapping resolves latest enrollment, class gender label, stats, and CSV rows", () => {
  const rows = mapStudents([
    {
      _id: "st1",
      firstName: "أحمد",
      fatherName: "سعيد",
      familyName: "العتيبي",
      birthDate: "2012-03-15T00:00:00.000Z",
      phoneNumber: "0501234567",
      isActive: true,
      isUnplaced: false,
      enrollments: [
        {
          enrolledAt: "2024-09-01",
          academicYear: { name: "1446" },
          classId: { name: "ثالث أ", gender: "male" },
        },
        {
          enrolledAt: "2025-09-01",
          academicYear: { name: "1447" },
          classId: { name: "رابع أ", gender: "male" },
        },
      ],
    },
    {
      _id: "st2",
      firstName: "سارة",
      isActive: false,
      isUnplaced: true,
    },
  ]);

  assert.equal(rows[0].name, "أحمد سعيد العتيبي");
  assert.equal(rows[0].academicYear, "1447");
  assert.equal(rows[0].roomNumber, "رابع أ - بنين");
  assert.equal(rows[0].birthdate, "15/03/2012");
  assert.equal(rows[1].roomNumber, "لا يوجد");
  assert.equal(rows[1].isUnplaced, true);

  assert.deepEqual(computeStudentStats(rows, { totalDocs: 40 }), {
    total: 40,
    visible: 2,
    active: 1,
    classes: 1,
  });

  const csv = buildStudentCsvData(rows);
  assert.equal(csv[0]["اسم الطالب"], "أحمد سعيد العتيبي");
  assert.equal(csv[0]["الفصل"], "رابع أ - بنين");
  assert.equal(extractEnrollmentItems({ data: { enrollments: [{ _id: "e1" }] } }).length, 1);
});

test("a teacher switched back on after her service ended can have it ended again", () => {
  const [backAtWork, stillOff] = mapTeachers([
    { _id: "t3", name: "غالية", isActive: true, serviceEndedAt: "2026-12-02T10:42:00.000Z" },
    { _id: "t4", name: "منى", isActive: false, serviceEndedAt: "2026-12-02T10:42:00.000Z" },
  ]);
  assert.equal(backAtWork.serviceEnded, false);
  assert.equal(stillOff.serviceEnded, true);
});

test("teacher mapping extracts direct subjects and offering subjects, stats, CSV, and roles", () => {
  const rows = mapTeachers([
    {
      _id: "t1",
      firstName: "خالد",
      familyName: "الحربي",
      phoneNumber: "0550000001",
      email: "k@school.test",
      isActive: true,
      subjects: [{ subjectName: "رياضيات" }, { name: "فيزياء" }],
    },
    {
      _id: "t2",
      name: "منى",
      isActive: false,
      serviceEndedAt: "2026-01-01",
      subjectOfferings: [{ subjectId: { subjectName: "فيزياء" } }],
    },
  ]);

  assert.equal(rows[0].subjects, "رياضيات - فيزياء");
  assert.equal(rows[1].subjects, "فيزياء");
  assert.equal(rows[1].serviceEnded, true);
  assert.deepEqual(computeTeacherStats(rows, { totalDocs: 12 }), {
    total: 12,
    visible: 2,
    active: 1,
    subjects: 2,
  });
  assert.equal(buildTeacherCsvData(rows)[0]["اسم المعلم"], "خالد الحربي");

  assert.equal(canRoleSetPassword("OWNER"), true);
  assert.equal(canRoleSetPassword("SUPERVISOR"), true);
  assert.equal(canRoleSetPassword("TEACHER"), false);
});

test("subject mapping classifies required, elective, and activity subjects and formats CSV", () => {
  const rows = mapSubjects([
    { _id: "s1", subjectName: "لغتي", subjectCode: "ARB", isRequiredForPromotion: true },
    { _id: "s2", subjectName: "فرنسي", isRequiredForPromotion: false },
    { _id: "s3", subjectName: "فنية", isActivity: true, isRequiredForPromotion: false },
  ]);

  assert.equal(rows[0].promotionRequirement, "مادة أساسية");
  assert.equal(rows[1].promotionRequirement, "مادة اختيارية");
  assert.equal(rows[2].promotionRequirement, "نشاط غير دراسي");
  assert.deepEqual(computeSubjectStats(rows, { totalDocs: 15 }), {
    total: 15,
    visible: 3,
    required: 1,
    elective: 2,
  });

  const csv = buildSubjectCsvData(rows);
  assert.equal(csv[0]["كود المادة"], "ARB");
  assert.equal(csv[1]["كود المادة"], "");

  assert.deepEqual(decrementPaginationTotal({ totalDocs: 5, page: 1 }), {
    totalDocs: 4,
    page: 1,
  });
  assert.equal(decrementPaginationTotal(null), null);
});
