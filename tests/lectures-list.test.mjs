import test from "node:test";
import assert from "node:assert/strict";

import {
  buildLecturesCsvRows,
  buildScheduleMap,
  computeCopySummary,
  computeEffectivePeriodsPerDay,
  computeLectureStats,
  getBucketCount,
  getClassLabel,
  getDayPeriodCount,
  getSubjectTone,
  mapLectures,
  pickDefaultTerm,
} from "../src/pages/School/Lectures/lecturesList.logic.js";

test("getDayPeriodCount and computeEffectivePeriodsPerDay scale stage periods proportionally on short days", () => {
  const settings = {
    periodsPerDay: 8,
    workSchedule: [
      { day: "sunday", isWorkingDay: true, periodsPerDay: 8 },
      { day: "thursday", isWorkingDay: true, periodsPerDay: 6 },
      { day: "friday", isWorkingDay: false, periodsPerDay: null },
    ],
  };

  assert.equal(getDayPeriodCount({ dayId: "friday", stagePeriods: 7, schoolSettings: settings }), 0);
  assert.equal(getDayPeriodCount({ dayId: "sunday", stagePeriods: 7, schoolSettings: settings }), 7);
  // floor(7 * 6 / 8) = 5
  assert.equal(getDayPeriodCount({ dayId: "thursday", stagePeriods: 7, schoolSettings: settings }), 5);
  assert.equal(getDayPeriodCount({ dayId: "thursday", stagePeriods: null, schoolSettings: settings }), 6);

  assert.equal(computeEffectivePeriodsPerDay({ periodsPerDay: 6 }, settings), 6);
  assert.equal(computeEffectivePeriodsPerDay(null, settings), 8);
});

test("getClassLabel strips embedded gender suffix and avoids duplicating room or class name", () => {
  assert.equal(
    getClassLabel({ name: "أولى متوسط/بنات", roomNumber: "1", gender: "female" }),
    "أولى متوسط - فصل 1 - بنات"
  );
  assert.equal(
    getClassLabel({ name: "ثاني أ", roomNumber: "ثاني أ", gender: "male" }),
    "ثاني أ - بنين"
  );
  assert.equal(getClassLabel(null), "");
});

test("mapLectures normalizes nested fields, builds schedule map, stats, and CSV rows", () => {
  const mapped = mapLectures(
    [
      {
        _id: "lec-1",
        classId: { _id: "c1", roomNumber: "101", gender: "female", gradeLevelId: { name: "الأول" } },
        teacherId: { _id: "t1", name: "سارة" },
        subjectOfferingId: {
          _id: "o1",
          subjectId: { _id: "s1", subjectName: "رياضيات", subjectCode: "M1" },
        },
        dayOfWeek: "Sunday",
        slot: 2,
      },
      {
        _id: "lec-2",
        classId: "c1",
        teacherId: { _id: "t1", name: "سارة" },
        subjectId: { _id: "s2", name: "علوم" },
        dayOfWeek: "sunday",
        slot: 2,
      },
    ],
    {
      getArabicDays: (d) => (d === "sunday" ? "الأحد" : d),
      getLectureOrder: (s) => `الحصة ${s}`,
    }
  );

  assert.equal(mapped[0].subject, "رياضيات - M1");
  assert.equal(mapped[0].className, "الأول - 101 - بنات");
  assert.equal(mapped[0].day, "الأحد");

  const map = buildScheduleMap(mapped);
  assert.equal(map.get("sunday:2").length, 2);

  assert.deepEqual(computeLectureStats(mapped), {
    total: 2,
    teachers: 1,
    subjects: 2,
  });

  const csv = buildLecturesCsvRows(mapped);
  assert.equal(csv[0]["المعلم"], "سارة");
  assert.equal(csv[0]["الحصة"], "الحصة 2");
});

test("copy summary, bucket count, default term selection, and subject tones behave deterministically", () => {
  assert.equal(getBucketCount([1, 2, 3]), 3);
  assert.equal(getBucketCount({ items: [1, 2] }), 2);
  assert.equal(getBucketCount(5), 5);
  assert.equal(getBucketCount("bad"), 0);

  assert.deepEqual(
    computeCopySummary({ created: [1, 2], unresolved: 1, needsTeacher: { docs: [1] }, teacherConflict: 0 }),
    { created: 2, unresolved: 1, needsTeacher: 1, teacherConflict: 0 }
  );

  const terms = [
    { value: "t1", status: "archived" },
    { value: "t2", status: "active" },
    { value: "t3", status: "upcoming" },
  ];
  assert.equal(pickDefaultTerm(terms, "t3").value, "t3");
  assert.equal(pickDefaultTerm(terms, "").value, "t2");

  const tone1 = getSubjectTone("math");
  const tone2 = getSubjectTone("math");
  assert.deepEqual(tone1, tone2);
  assert.ok(tone1.bg && tone1.border && tone1.accent);
});
