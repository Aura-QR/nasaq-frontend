import test from "node:test";
import assert from "node:assert/strict";

import {
  adminRoleLabel,
  computeCoveredRatio,
  formatLoadSummary,
  getHistoryTeacherNames,
  getSupervisorRecord,
  isValidPlannedAbsence,
  mergeBoardWithSupervisors,
  normalizeActiveTeachers,
  normalizeSupervisorRows,
  splitSuggestions,
} from "../src/pages/School/Duty/coverageBoard.logic.js";

test("normalizeSupervisorRows and getSupervisorRecord handle arrays, envelopes, and single objects", () => {
  assert.deepEqual(normalizeSupervisorRows(null), []);
  assert.deepEqual(normalizeSupervisorRows([{ id: 1 }]), [{ id: 1 }]);
  assert.deepEqual(normalizeSupervisorRows({ items: [{ id: 2 }] }), [{ id: 2 }]);
  assert.deepEqual(normalizeSupervisorRows({ data: [{ id: 3 }] }), [{ id: 3 }]);
  assert.deepEqual(getSupervisorRecord({ id: 4 }), { id: 4 });
});

test("mergeBoardWithSupervisors overlays explicit supervisor record while falling back to coverage data", () => {
  const merged = mergeBoardWithSupervisors(
    {
      date: "2026-10-01",
      supervisors: { teacherIds: ["t1"], teacherNames: ["أمل"], notes: "قديم" },
    },
    { teacherIds: ["t2"], teacherNames: ["سارة"], notes: "جديد" }
  );

  assert.deepEqual(merged.supervisorIds, ["t2"]);
  assert.equal(merged.supervisorNotes, "جديد");
  assert.deepEqual(merged.board.supervisors.teacherNames, ["سارة"]);

  const fallback = mergeBoardWithSupervisors(
    {
      date: "2026-10-01",
      supervisors: { teacherIds: ["t1"], teacherNames: ["أمل"], notes: "قديم" },
    },
    null
  );
  assert.deepEqual(fallback.supervisorIds, ["t1"]);
  assert.equal(fallback.supervisorNotes, "قديم");
});

test("normalizeActiveTeachers filters inactive/deleted records and computeCoveredRatio handles zero need", () => {
  const teachers = normalizeActiveTeachers({
    data: [
      { _id: "1", fullName: "معلمة ١", isActive: true },
      { _id: "2", name: "موقوفة", isActive: false },
      { _id: "3", name: "محذوفة", deletedAt: "2026-01-01" },
      { id: "4", name: " معلمة ٢ " },
    ],
  });
  assert.deepEqual(teachers, [
    { id: "1", name: "معلمة ١" },
    { id: "4", name: "معلمة ٢" },
  ]);

  assert.equal(computeCoveredRatio({ needCover: 0, covered: 0 }), 0);
  assert.equal(computeCoveredRatio({ needCover: 3, covered: 2 }), 67);
});

test("splitSuggestions, adminRoleLabel, formatLoadSummary, getHistoryTeacherNames, and isValidPlannedAbsence work accurately", () => {
  const { teachers, admins } = splitSuggestions([
    { teacherId: "t1", type: "Teacher" },
    { teacherId: "a1", type: "Admin", role: "MANAGER" },
    { teacherId: "t2" },
    { teacherId: "a2", type: "Admin", role: "SUPERVISOR" },
  ]);
  assert.deepEqual(
    teachers.map((t) => t.teacherId),
    ["t1", "t2"]
  );
  assert.deepEqual(
    admins.map((a) => a.teacherId),
    ["a1", "a2"]
  );

  assert.equal(adminRoleLabel("SUPERVISOR"), "مدير المدرسة");
  assert.equal(adminRoleLabel("MANAGER"), "مساعد إداري");

  assert.equal(
    formatLoadSummary({ periodsToday: 3, coversToday: 1, weeklyPeriods: 18 }),
    "حصصه اليوم 3 · احتياط اليوم 1 · النصاب 18"
  );
  assert.equal(formatLoadSummary(null), "");

  assert.deepEqual(
    getHistoryTeacherNames({ teachers: [{ fullName: "أحمد" }, "منى", {}] }),
    ["أحمد", "منى"]
  );

  assert.equal(
    isValidPlannedAbsence(
      { teacherId: "t1", date: "2026-10-01", dateTo: "2026-10-05", reason: "إجازة" },
      "2026-10-31"
    ),
    true
  );
  assert.equal(
    isValidPlannedAbsence(
      { teacherId: "t1", date: "2026-10-05", dateTo: "2026-10-01", reason: "إجازة" },
      "2026-11-04"
    ),
    false
  );
  assert.equal(
    isValidPlannedAbsence(
      { teacherId: "t1", date: "2026-10-01", dateTo: "2026-10-02", reason: "   " },
      "2026-10-31"
    ),
    false
  );
});
