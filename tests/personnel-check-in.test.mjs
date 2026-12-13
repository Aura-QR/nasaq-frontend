/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractRecord,
  lateReasonRequiredFrom,
  unwrapPage,
  formatMinutes,
  hasMeasuredValue,
  verificationLabel,
  lateReasonStatusLabel,
  excusableDate,
  resolveConflictCheckIn,
  resolveConflictCheckOut,
} from '../src/components/Attendance/PersonnelCheckIn/checkIn.logic.js';

test('extractRecord supports direct teacher payload and nested staff record payload', () => {
  assert.deepEqual(extractRecord({ data: { checkInAt: '07:30' } }), { checkInAt: '07:30' });
  assert.deepEqual(
    extractRecord({ data: { record: { checkInAt: '07:35' } } }, { unwrapNested: true }),
    { checkInAt: '07:35' }
  );
  assert.equal(extractRecord({ status: false }), null);
});

test('lateReasonRequiredFrom detects both top-level and nested flags', () => {
  assert.equal(lateReasonRequiredFrom({ data: { lateReasonRequired: true } }), true);
  assert.equal(lateReasonRequiredFrom({ data: { record: { lateReasonRequired: true } } }), true);
  assert.equal(lateReasonRequiredFrom({ data: {} }), false);
});

test('unwrapPage extracts rows and meta cleanly', () => {
  assert.deepEqual(unwrapPage({ data: { data: [{ _id: '1' }], meta: { total: 1 } } }), {
    rows: [{ _id: '1' }],
    meta: { total: 1 },
  });
  assert.deepEqual(unwrapPage({ status: false }), { rows: [], meta: {} });
});

test('formatMinutes, hasMeasuredValue, verificationLabel, and lateReasonStatusLabel match UI labels', () => {
  assert.equal(formatMinutes(15), '15 د');
  assert.equal(formatMinutes(90, { duration: true }), '1 س 30 د');
  assert.equal(formatMinutes(''), '');
  assert.equal(hasMeasuredValue(0), true);
  assert.equal(hasMeasuredValue(null), false);
  assert.equal(hasMeasuredValue(''), false);
  assert.equal(verificationLabel({ gps: true, network: true }), 'GPS + شبكة');
  assert.equal(verificationLabel({ gps: false, network: true }), 'شبكة فقط');
  assert.equal(lateReasonStatusLabel('pending'), 'بانتظار القرار');
  assert.equal(lateReasonStatusLabel('accepted'), 'مقبول');
  assert.equal(lateReasonStatusLabel('rejected'), 'مرفوض');
  assert.equal(lateReasonStatusLabel('unknown'), '—');
});

test('excusableDate enforces the 14-day window inclusively', () => {
  const now = new Date('2026-12-14T12:00:00');
  assert.equal(excusableDate('2026-12-14', now), true);
  assert.equal(excusableDate('2026-12-01', now), true);
  assert.equal(excusableDate('2026-11-30', now), false);
  assert.equal(excusableDate('invalid', now), false);
});

test('409 conflict resolvers preserve teacher and staff shapes', () => {
  assert.deepEqual(
    resolveConflictCheckIn(
      { statusCode: 409, data: { alreadyCheckedIn: true, checkInAt: '07:30' } },
      '2026-12-13'
    ),
    { alreadyCheckedIn: true, checkInAt: '07:30', date: '2026-12-13' }
  );
  assert.deepEqual(
    resolveConflictCheckIn(
      { statusCode: 409, data: { alreadyCheckedIn: true, record: { checkInAt: '07:40' } } },
      '2026-12-13',
      { nestedRecord: true }
    ),
    { checkInAt: '07:40', date: '2026-12-13' }
  );
  assert.deepEqual(
    resolveConflictCheckOut(
      { statusCode: 409, data: { checkOutAt: '14:00' } },
      { checkInAt: '07:30', date: '2026-12-13' },
      '2026-12-13'
    ),
    { checkInAt: '07:30', checkOutAt: '14:00', date: '2026-12-13' }
  );
  assert.deepEqual(
    resolveConflictCheckOut(
      { statusCode: 409, data: { alreadyCheckedOut: true, record: { checkOutAt: '14:15' } } },
      { checkInAt: '07:40' },
      '2026-12-13',
      { nestedRecord: true }
    ),
    { checkInAt: '07:40', checkOutAt: '14:15', date: '2026-12-13' }
  );
});
