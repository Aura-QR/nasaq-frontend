import test from "node:test";
import assert from "node:assert/strict";

import {
  buildSchoolSettingsUpdatePayload,
  createDefaultWorkSchedule,
  extractNationalityOptions,
  extractSettings,
  getFirstWorkingStartTime,
  getLoadErrorMessage,
  isValidAttendanceLocation,
  normalizeNetworkIps,
  normalizePassingGrade,
  normalizePeriodsPerDay,
  normalizeWorkSchedule,
  normalizeWorkStartTime,
  sameAttendanceLocation,
  sameNetworkIps,
  sameWorkSchedule,
  validateWorkSchedule,
} from "../src/pages/SchoolSettings/schoolSettings.logic.js";

test("passing grade, periods per day, and work start time normalizers clamp and parse formats", () => {
  assert.equal(normalizePassingGrade(120), 100);
  assert.equal(normalizePassingGrade(-5), 0);
  assert.equal(normalizePassingGrade("bad"), 50);

  assert.equal(normalizePeriodsPerDay(12), 10);
  assert.equal(normalizePeriodsPerDay(0), 1);
  assert.equal(normalizePeriodsPerDay(6.6), 7);

  assert.equal(normalizeWorkStartTime("07:30:00"), "07:30");
  assert.equal(normalizeWorkStartTime("2026-09-01T08:15:00.000Z"), "08:15");
  assert.equal(normalizeWorkStartTime(""), "");
});

test("workSchedule creation, normalization, comparison, and validation enforce working-day rules", () => {
  const defaultSched = createDefaultWorkSchedule("07:15", 8);
  assert.equal(defaultSched.length, 7);
  assert.equal(defaultSched.filter((d) => d.isWorkingDay).length, 5);
  assert.equal(getFirstWorkingStartTime(defaultSched), "07:15");
  assert.equal(validateWorkSchedule(defaultSched), "");

  const allOff = defaultSched.map((d) => ({ ...d, isWorkingDay: false }));
  assert.equal(validateWorkSchedule(allOff), "يجب تحديد يوم عمل واحد على الأقل");

  const badTimes = defaultSched.map((d) =>
    d.day === "sunday" ? { ...d, startTime: "15:00", endTime: "14:00" } : d
  );
  assert.equal(
    validateWorkSchedule(badTimes),
    "وقت نهاية دوام الأحد يجب أن يكون بعد وقت البداية"
  );

  const partial = normalizeWorkSchedule([
    { day: "sunday", isWorkingDay: true, startTime: "07:00", endTime: "13:00", periodsPerDay: 6 },
  ]);
  assert.equal(partial.filter((d) => d.isWorkingDay).length, 1);
  assert.equal(sameWorkSchedule(partial, partial), true);
  assert.equal(sameWorkSchedule(partial, defaultSched), false);
});

test("nationality options extract from arrays or key-value maps and sort in Arabic", () => {
  const fromArray = extractNationalityOptions({
    data: {
      nationalities: [
        { code: "eg", nameAr: "مصر" },
        { code: "sa", nameAr: "السعودية" },
        { code: "SA", nameAr: "السعودية مكرر" },
      ],
    },
  });
  assert.deepEqual(
    fromArray.map((o) => o.code),
    ["SA", "EG"]
  );

  const fromMap = extractNationalityOptions({
    data: { nationalities: { sa: "السعودية", ae: "الإمارات" } },
  });
  assert.equal(fromMap.length, 2);
});

test("attendance coordinates and network IPs validate and compare accurately", () => {
  assert.equal(isValidAttendanceLocation(0, 0), false);
  assert.equal(isValidAttendanceLocation(24.7136, 46.6753), true);
  assert.equal(isValidAttendanceLocation(95, 46), false);
  assert.equal(sameAttendanceLocation("", "", null, null), true);
  assert.equal(sameAttendanceLocation("24.7", "46.6", 24.7, 46.6), true);

  assert.deepEqual(normalizeNetworkIps([" 1.2.3.4 ", "1.2.3.4", ""]), ["1.2.3.4"]);
  assert.equal(sameNetworkIps(["1.1.1.1", "2.2.2.2"], ["2.2.2.2", "1.1.1.1"]), true);
});

test("buildSchoolSettingsUpdatePayload restricts attendance fields to OWNER/SUPERVISOR only", () => {
  const base = {
    defaultPassingGrade: 60,
    localNationalities: ["SA"],
    periodsPerDay: 7,
    workSchedule: createDefaultWorkSchedule(),
    workStartTime: "07:00",
    timezone: "Asia/Riyadh",
    checkInRadiusMeters: 150,
    schoolNetworkIps: ["10.0.0.1"],
    hasValidLocation: true,
    locationLat: 24.7,
    locationLng: 46.6,
  };

  const restricted = buildSchoolSettingsUpdatePayload({
    ...base,
    canEditAttendanceSettings: false,
  });
  assert.deepEqual(Object.keys(restricted).sort(), [
    "defaultPassingGrade",
    "localNationalities",
  ]);

  const full = buildSchoolSettingsUpdatePayload({
    ...base,
    canEditAttendanceSettings: true,
  });
  assert.deepEqual(full.location, { lat: 24.7, lng: 46.6 });
  assert.equal(full.timezone, "Asia/Riyadh");
  assert.equal(full.checkInRadiusMeters, 150);

  assert.equal(
    extractSettings({ data: { school: { settings: { defaultPassingGrade: 55 } } } })
      .defaultPassingGrade,
    55
  );
  assert.ok(
    getLoadErrorMessage({ response: { status: 404 } }).includes("50")
  );
});
