/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import { countedNote } from '../src/pages/School/PlatformStats/countedNote.js';

test('returns null when the period has already ended (to < today)', () => {
  assert.equal(
    countedNote({ to: '2026-11-30', countedTo: '2026-11-30' }, '2026-12-08'),
    null
  );
  // Even if countedTo is earlier than to (e.g. Friday or remote-only), no note for ended periods.
  assert.equal(
    countedNote({ to: '2026-11-30', countedTo: '2026-11-26' }, '2026-12-08'),
    null
  );
  assert.equal(
    countedNote({ to: '2026-11-30', countedTo: null }, '2026-12-08'),
    null
  );
});

test('returns until note when to > today and countedTo is set', () => {
  assert.deepEqual(
    countedNote({ to: '2026-12-31', countedTo: '2026-12-07' }, '2026-12-08'),
    { kind: 'until', date: '2026-12-07' }
  );
});

test('returns none note when to > today and countedTo is null', () => {
  assert.deepEqual(
    countedNote({ to: '2026-12-20', countedTo: null }, '2026-12-08'),
    { kind: 'none' }
  );
});

test('treats to === today as a period that has not ended', () => {
  assert.deepEqual(
    countedNote({ to: '2026-12-08', countedTo: '2026-12-07' }, '2026-12-08'),
    { kind: 'until', date: '2026-12-07' }
  );
  assert.deepEqual(
    countedNote({ to: '2026-12-08', countedTo: '2026-12-08' }, '2026-12-08'),
    { kind: 'until', date: '2026-12-08' }
  );
  assert.deepEqual(
    countedNote({ to: '2026-12-08', countedTo: null }, '2026-12-08'),
    { kind: 'none' }
  );
});
