/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dailyAbsenceRate,
  extractSettings,
  extractDirectoryList,
  extractAttendancePage,
  extractAbsentList,
  extractAttendanceSummary,
  getTeacherName,
  getStaffName,
  getStaffId,
  roleLabel,
  formatMinutes,
  zonedLocalToIso,
  formatTimeForInput,
  verificationLabel,
  isValidSchoolLocation,
  filterVisibleRecords,
  computeTeacherSummaryTotals,
  computeStaffSummaryTotals,
  sortTeacherSummaryRows,
  buildEditAttendancePayload,
} from '../src/pages/School/PersonnelAttendance/attendanceAdmin.logic.js';

test('dailyAbsenceRate computes fallback only on ended working days with valid counts', () => {
  assert.equal(dailyAbsenceRate({ isWorkingDay: false, dayEnded: true, absent: 2, expected: 10 }), null);
  assert.equal(dailyAbsenceRate({ isWorkingDay: true, dayEnded: false, absent: 2, expected: 10 }), null);
  assert.equal(dailyAbsenceRate({ isWorkingDay: true, dayEnded: true, absenceRate: 12.5, absent: 0, expected: 10 }), 12.5);
  assert.equal(dailyAbsenceRate({ isWorkingDay: true, dayEnded: true, absent: 3, expected: 20 }), 15);
  assert.equal(dailyAbsenceRate({ isWorkingDay: true, dayEnded: true, absent: 25, expected: 20 }), null);
});

test('extractSettings unwraps nested data and school settings shapes', () => {
  assert.deepEqual(extractSettings({ status: false }), {});
  assert.deepEqual(
    extractSettings({ data: { school: { settings: { teacherCheckInEnabled: true } } } }),
    { teacherCheckInEnabled: true }
  );
  assert.deepEqual(
    extractSettings({ data: { data: { settings: { staffCheckInEnabled: true } } } }),
    { staffCheckInEnabled: true }
  );
});

test('extractDirectoryList supports docs, items, results, teachers, and staffMembers', () => {
  assert.deepEqual(extractDirectoryList({ data: { docs: [{ _id: '1' }] } }), [{ _id: '1' }]);
  assert.deepEqual(extractDirectoryList({ data: { staffMembers: [{ _id: 's1' }] } }, 'staffMembers'), [{ _id: 's1' }]);
  assert.deepEqual(extractDirectoryList({ status: false }), []);
});

test('extractAttendancePage handles flat arrays, wrapped data, and meta', () => {
  assert.deepEqual(
    extractAttendancePage({ data: [{ _id: '1' }], meta: { totalPages: 3 } }),
    { rows: [{ _id: '1' }], meta: { totalPages: 3 } }
  );
  assert.deepEqual(
    extractAttendancePage({ data: { data: [{ _id: '2' }], meta: { totalPages: 4 } } }),
    { rows: [{ _id: '2' }], meta: { totalPages: 4 } }
  );
  assert.deepEqual(extractAttendancePage({ status: false }), { rows: [], meta: {} });
});

test('extractAbsentList reads absentTeachers and absentStaff with working-day flags', () => {
  assert.deepEqual(
    extractAbsentList({ data: { absentTeachers: [{ _id: 't1' }], isWorkingDay: true } }, { listKey: 'absentTeachers' }),
    { items: [{ _id: 't1' }], isWorkingDay: true, message: '' }
  );
  assert.deepEqual(
    extractAbsentList(
      { data: { absentStaff: [], isWorkingDay: false, message: 'إجازة' } },
      { listKey: 'absentStaff', fallbackToArray: false }
    ),
    { items: [], isWorkingDay: false, message: 'إجازة' }
  );
});

test('extractAttendanceSummary reads overview, totals, and workingDays for both modes', () => {
  const teacherRes = {
    data: {
      overview: { attendanceRate: 96 },
      totalTeachers: 12,
      workingDays: 20,
      dateFrom: '2026-11-01',
      dateTo: '2026-11-30',
      data: [{ teacherId: 't1' }],
    },
  };
  assert.deepEqual(extractAttendanceSummary(teacherRes, { totalKey: 'totalTeachers' }), {
    rows: [{ teacherId: 't1' }],
    overview: { attendanceRate: 96 },
    totalCount: 12,
    workingDays: 20,
    dateFrom: '2026-11-01',
    dateTo: '2026-11-30',
  });

  const staffRes = {
    totalStaff: 5,
    workingDays: 18,
    data: [{ staffId: 's1' }],
  };
  assert.deepEqual(extractAttendanceSummary(staffRes, { totalKey: 'totalStaff' }), {
    rows: [{ staffId: 's1' }],
    overview: null,
    totalCount: 5,
    workingDays: 18,
    dateFrom: '',
    dateTo: '',
  });
});

test('name, id, role, verification, duration, and location helpers match existing labels', () => {
  assert.equal(getTeacherName({ teacherId: { firstName: 'أحمد', familyName: 'علي' } }), 'أحمد علي');
  assert.equal(getTeacherName({}), 'معلم');
  assert.equal(getStaffName({ username: 'guard01' }), 'guard01');
  assert.equal(getStaffName({}), 'إداري / مشرف');
  assert.equal(getStaffId({ staffId: { _id: 'u9' } }), 'u9');

  assert.equal(roleLabel('SUPERVISOR'), 'مدير المدرسة');
  assert.equal(roleLabel('STAFF', 'حارس'), 'حارس');
  assert.equal(roleLabel('STAFF'), 'موظف خدمات');
  assert.equal(roleLabel('MANAGER'), 'مساعد إداري');

  assert.equal(verificationLabel({ gps: true, network: true }), 'GPS + شبكة');
  assert.equal(verificationLabel({ gps: true, network: false }), 'GPS فقط');
  assert.equal(verificationLabel({ gps: false, network: true }), 'شبكة فقط');
  assert.equal(verificationLabel({ gps: false, network: false }), 'غير متحقق');

  assert.equal(formatMinutes(75, { duration: true }), '1 س 15 د');
  assert.equal(formatMinutes(120, { duration: true }), '2 س');
  assert.equal(formatMinutes(20), '20 د');

  assert.equal(isValidSchoolLocation({ lat: 24.7136, lng: 46.6753 }), true);
  assert.equal(isValidSchoolLocation({ lat: 0, lng: 0 }), false);
  assert.equal(isValidSchoolLocation({ lat: 95, lng: 10 }), false);
});

test('zonedLocalToIso round-trips accurately with formatTimeForInput in Asia/Riyadh', () => {
  const iso = zonedLocalToIso('2026-12-13', '07:45', 'Asia/Riyadh');
  assert.equal(iso, '2026-12-13T04:45:00.000Z');
  assert.equal(formatTimeForInput(iso, 'Asia/Riyadh'), '07:45');
});

test('filterVisibleRecords handles all, weak, and today filters', () => {
  const records = [
    { _id: '1', date: '2026-12-13', method: 'location', verification: { gps: true, network: false } },
    { _id: '2', date: '2026-12-13', method: 'location', verification: { gps: true, network: true } },
    { _id: '3', date: '2026-12-12', method: 'manual', verification: { gps: false, network: false } },
  ];
  assert.equal(filterVisibleRecords(records, 'all', '2026-12-13').length, 3);
  assert.deepEqual(filterVisibleRecords(records, 'weak', '2026-12-13').map((r) => r._id), ['1']);
  assert.deepEqual(filterVisibleRecords(records, 'today', '2026-12-13').map((r) => r._id), ['1', '2']);
});

test('summary totals and sorting handle nulls and early-leave breakdowns', () => {
  const teacherRows = [
    { teacherId: 't2', teacherName: 'يوسف', daysPresent: 10, daysAbsent: 2, daysAbsentExcused: 1, daysAbsentUnexcused: 1, daysLeftEarly: 2, daysLeftEarlyApproved: 1, daysLeftEarlyUnapproved: 1, attendanceRate: 83.3 },
    { teacherId: 't1', teacherName: 'أحمد', daysPresent: 12, daysAbsent: 0, attendanceRate: null },
  ];
  const totals = computeTeacherSummaryTotals(teacherRows);
  assert.equal(totals.daysPresent, 22);
  assert.equal(totals.daysLeftEarlyApproved, 1);
  assert.equal(totals.daysLeftEarlyUnapproved, 1);

  const byRateDesc = sortTeacherSummaryRows(teacherRows, { key: 'attendanceRate', direction: 'desc' }, '');
  assert.deepEqual(byRateDesc.map((r) => r.teacherId), ['t2', 't1']);

  const filtered = sortTeacherSummaryRows(teacherRows, { key: 'teacherName', direction: 'asc' }, 't1');
  assert.deepEqual(filtered.map((r) => r.teacherId), ['t1']);

  const staffTotals = computeStaffSummaryTotals([
    { daysPresent: 5, daysAbsent: 1, daysExcused: 1, daysLate: 2, daysLeftEarly: 0, daysMissingCheckOut: 1 },
  ]);
  assert.deepEqual(staffTotals, {
    daysPresent: 5,
    daysAbsent: 1,
    daysExcused: 1,
    daysLate: 2,
    daysLeftEarly: 0,
    daysMissingCheckOut: 1,
  });
});

test('buildEditAttendancePayload sends only changed timestamps alongside notes', () => {
  const record = {
    date: '2026-12-13',
    checkInAt: '2026-12-13T04:45:00.000Z',
    checkOutAt: '2026-12-13T11:30:00.000Z',
  };
  assert.deepEqual(
    buildEditAttendancePayload(record, { checkInAt: '07:45', checkOutAt: '14:30', notes: 'ملاحظة' }, 'Asia/Riyadh'),
    { notes: 'ملاحظة' }
  );
  assert.deepEqual(
    buildEditAttendancePayload(record, { checkInAt: '08:00', checkOutAt: '14:30', notes: 'تعديل' }, 'Asia/Riyadh'),
    { notes: 'تعديل', checkInAt: '2026-12-13T05:00:00.000Z' }
  );
});
