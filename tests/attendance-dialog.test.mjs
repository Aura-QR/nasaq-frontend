import test from "node:test";
import assert from "node:assert/strict";

import {
  buildAttendanceCreatePayload,
  incrementPaginationTotal,
  mapAttendanceItem,
  mergeUpdatedAttendanceItem,
  normalizeAttendanceForEdit,
  prepareAttendanceEditChanges,
} from "../src/pages/School/Attendance/attendanceDialog.logic.js";

test("mapAttendanceItem and normalizeAttendanceForEdit extract populated student, class, and year", () => {
  const raw = {
    _id: "att1",
    studentId: { _id: "st1", firstName: "علي", fatherName: "حسن", familyName: "الحربي" },
    classId: { _id: "cl1", academicYearId: { name: "1447" } },
    date: "2026-12-10T00:00:00.000Z",
  };

  const mapped = mapAttendanceItem(raw);
  assert.equal(mapped.id, "att1");
  assert.equal(mapped.name, "علي حسن الحربي");
  assert.equal(mapped.studentId, "st1");
  assert.equal(mapped.classId, "cl1");

  const normalized = normalizeAttendanceForEdit(raw);
  assert.equal(normalized.date, "2026-12-10");
  assert.equal(normalized.academicYear, "1447");
  assert.equal(normalized.classId, "cl1");
  assert.equal(normalized.studentId, "st1");
});

test("payload builders, pagination increment, and item merge behave deterministically", () => {
  assert.deepEqual(
    buildAttendanceCreatePayload({
      classId: "c1",
      studentId: "s1",
      date: "2026-12-13",
    }),
    { classId: "c1", studentId: "s1", date: "2026-12-13" }
  );

  assert.deepEqual(
    prepareAttendanceEditChanges({ academicYear: "1447", date: "2026-12-14", studentId: "s2" }),
    { date: "2026-12-14", studentId: "s2" }
  );

  assert.deepEqual(
    incrementPaginationTotal({ totalDocs: 10, limit: 10, totalPages: 1 }),
    { totalDocs: 11, limit: 10, totalPages: 2 }
  );
  assert.equal(incrementPaginationTotal(null), null);

  const merged = mergeUpdatedAttendanceItem(
    [
      { _id: "a1", date: "2026-12-10" },
      { _id: "a2", date: "2026-12-11" },
    ],
    { _id: "a1" },
    { date: "2026-12-12" }
  );
  assert.equal(merged[0].date, "2026-12-12");
  assert.equal(merged[1].date, "2026-12-11");
});
