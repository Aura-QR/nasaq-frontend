/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDisplayName,
  getSubjectData,
  getClassData,
  getClassRowData,
  getSlotLabel,
  isLectureOnDay,
  filterCurrentYearLectures,
  isActivityLecture,
  filterCurrentYearEvaluations,
  isPendingProjectSubmission,
  resolveTeacherId,
  getGreetingForHour,
  buildAttendancePath,
} from '../src/pages/TeacherDashboard/teacherDashboard.logic.js';

test('getDisplayName picks first non-placeholder teacher name across nested sources', () => {
  assert.equal(getDisplayName({ name: 'المعلم' }, { fullName: 'أحمد خالد' }), 'أحمد خالد');
  assert.equal(getDisplayName({ user: { firstName: 'سارة', lastName: 'علي' } }), 'سارة علي');
  assert.equal(getDisplayName(null, { name: 'المعلم' }), '');
});

test('getSubjectData and getClassData format labels cleanly without duplicate grade/room', () => {
  assert.deepEqual(
    getSubjectData({ subject: { name: 'الرياضيات', code: 'MATH1' } }),
    { name: 'الرياضيات', code: 'MATH1', label: 'الرياضيات - MATH1' }
  );
  assert.deepEqual(
    getClassData({ class: { gradeLevelId: { name: 'الأول' }, roomNumber: 'أ', academicYearId: { name: '2026' } } }),
    { name: 'الأول - أ', details: '2026' }
  );
  assert.deepEqual(
    getClassRowData({ _id: 'c1', gradeLevelId: { name: 'الأول' }, name: 'الأول', __studentCount: 24 }),
    { id: 'c1', label: 'الأول', students: 24 }
  );
});

test('slot labels and day-of-week matching support English and Arabic aliases', () => {
  assert.equal(getSlotLabel({ slot: 1 }), 'الحصة الأولى');
  assert.equal(getSlotLabel({ period: 12 }), 'الحصة 12');
  assert.equal(getSlotLabel({}), 'حصة غير محددة');

  const sunday = new Date('2026-12-13T10:00:00');
  assert.equal(isLectureOnDay({ dayOfWeek: 'الأحد' }, sunday), true);
  assert.equal(isLectureOnDay({ day: 'sun' }, sunday), true);
  assert.equal(isLectureOnDay({ dayOfWeek: 'الاثنين' }, sunday), false);
});

test('filterCurrentYearLectures excludes prior-year classes and lectures from old classes', () => {
  const classes = [
    { _id: 'c-cur', academicYearId: 'y-2026' },
    { _id: 'c-old', academicYearId: 'y-2025' },
  ];
  const lectures = [
    { _id: 'l1', classId: 'c-cur' },
    { _id: 'l2', classId: 'c-old' },
    { _id: 'l3', academicYearId: 'y-2026', classId: 'c-other' },
    { _id: 'l4', academicYearId: 'y-2025', classId: 'c-cur' },
  ];
  const { currentClasses, lectureList } = filterCurrentYearLectures(lectures, classes, 'y-2026');
  assert.deepEqual(currentClasses.map((c) => c._id), ['c-cur']);
  assert.deepEqual(lectureList.map((l) => l._id), ['l1', 'l3']);
});

test('activity lectures are excluded from preparable counts, and historical evaluations are filtered out', () => {
  assert.equal(isActivityLecture({ subject: { isActivity: true } }), true);
  assert.equal(isActivityLecture({ subjectOffering: { subjectId: { isActivity: true } } }), true);
  assert.equal(isActivityLecture({ subject: { isActivity: false } }), false);

  const items = [
    { _id: 'e1', academicYearId: 'y-2026', classes: ['c1'] },
    { _id: 'e2', academicYearId: 'y-2025', classes: ['c1'] },
    { _id: 'e3', classes: [] },
  ];
  assert.deepEqual(filterCurrentYearEvaluations(items, 'y-2026').map((i) => i._id), ['e1']);
});

test('pending project submissions, teacher ID resolution, greeting, and attendance path work accurately', () => {
  assert.equal(isPendingProjectSubmission({ grade: null }), true);
  assert.equal(isPendingProjectSubmission({ grade: '' }), true);
  assert.equal(isPendingProjectSubmission({ grade: 0 }), false);
  assert.equal(isPendingProjectSubmission({ grade: '10' }), false);

  assert.equal(resolveTeacherId({ user: { teacherId: 't-7' } }, { _id: 'u-1' }), 't-7');
  assert.equal(resolveTeacherId({}, { _id: 'u-1' }), 'u-1');

  assert.equal(getGreetingForHour(9), 'صباح الخير');
  assert.equal(getGreetingForHour(14), 'مساء الخير');
  assert.equal(getGreetingForHour(20), 'مساء النور');

  assert.equal(
    buildAttendancePath({ _id: 'lec1', classId: 'cls1' }, new Date(2026, 11, 13)),
    '/teacher/attendance?classId=cls1&lectureId=lec1&date=2026-12-13'
  );
});
