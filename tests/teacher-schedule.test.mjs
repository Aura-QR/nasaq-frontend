/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDutySupervisorAssignment,
  getDutySupervisorEntries,
  resolveTeacherId,
  getClassLabel,
  getLectureDayKey,
  getLecturePreparationState,
  computePreparationCounts,
  getStartOfWeek,
  formatLocalDate,
  buildPreparationTargetPath,
  PREPARATION_STATE,
} from '../src/pages/TeacherSchedule/teacherSchedule.logic.js';

test('extractDutySupervisorAssignment and getDutySupervisorEntries resolve matching day and parallel names', () => {
  const assignment = extractDutySupervisorAssignment(
    {
      data: [
        { date: '2026-12-12', supervisors: ['t1'] },
        { date: '2026-12-13', teacherIds: ['t2'], teacherNames: ['أحمد'] },
      ],
    },
    '2026-12-13'
  );
  assert.equal(assignment.date, '2026-12-13');
  assert.deepEqual(getDutySupervisorEntries(assignment), [{ ids: ['t2'], name: 'أحمد' }]);
});

test('resolveTeacherId only accepts 24-char Mongo IDs', () => {
  const valid = '65f1234567890abcdef12345';
  assert.equal(resolveTeacherId({ teacherId: 'not-an-id' }, { _id: valid }), valid);
  assert.equal(resolveTeacherId({ teacherId: 'short' }, {}), '');
});

test('getClassLabel and getLectureDayKey format Arabic labels and normalize aliases', () => {
  assert.equal(
    getClassLabel({ class: { gradeLevelId: { name: 'الأول' }, roomNumber: '3' } }),
    'الأول - فصل 3'
  );
  assert.equal(getClassLabel({}), 'فصل غير محدد');
  assert.equal(getLectureDayKey({ dayOfWeek: 'الإثنين' }), 'monday');
  assert.equal(getLectureDayKey({ day: 'THU' }), 'thursday');
  assert.equal(getLectureDayKey({ day: 'unknown' }), '');
});

test('getLecturePreparationState and computePreparationCounts separate sent, draft, none, and exclude activities', () => {
  const lectures = [
    { _id: '1', subject: { isActivity: true } },
    { _id: '2', schedulePreparation: null },
    { _id: '3', schedulePreparation: { _id: 'p1', isComplete: false } },
    { _id: '4', schedulePreparation: { _id: 'p2', isComplete: true } },
  ];
  assert.equal(getLecturePreparationState(lectures[0]), PREPARATION_STATE.activity);
  assert.equal(getLecturePreparationState(lectures[1]), PREPARATION_STATE.none);
  assert.equal(getLecturePreparationState(lectures[2]), PREPARATION_STATE.draft);
  assert.equal(getLecturePreparationState(lectures[3]), PREPARATION_STATE.sent);
  assert.deepEqual(computePreparationCounts(lectures), { sent: 1, draft: 1, none: 1 });
});

test('getStartOfWeek snaps any date to Sunday and buildPreparationTargetPath routes complete vs draft vs new', () => {
  const wednesday = new Date('2026-12-16T10:00:00');
  const weekStart = getStartOfWeek(wednesday);
  assert.equal(formatLocalDate(weekStart), '2026-12-13');

  assert.equal(
    buildPreparationTargetPath(
      { _id: 'l1', schedulePreparation: { _id: 'p1', isComplete: true } },
      { isPreparationMode: false, weekStart }
    ),
    '/teacher/preparations/p1?returnTo=%2Fteacher%2Fschedule%3FweekOf%3D2026-12-13'
  );
  assert.equal(
    buildPreparationTargetPath(
      { _id: 'l1', schedulePreparation: { _id: 'p2', isComplete: false } },
      { isPreparationMode: true, weekStart }
    ),
    '/teacher/preparations/edit/p2?returnTo=%2Fteacher%2Fschedule%3Fmode%3Dprepare%26weekOf%3D2026-12-13'
  );
  assert.equal(
    buildPreparationTargetPath({ _id: 'l1' }, { isPreparationMode: false, weekStart }),
    '/teacher/preparations/add?lectureId=l1&returnTo=%2Fteacher%2Fschedule%3FweekOf%3D2026-12-13'
  );
});
