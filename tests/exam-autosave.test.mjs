/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSubmitPayload,
  isExamClosedSaveError,
  isRetryableSaveError,
  mergeRestoredAnswers,
  normalizeStartedExam,
} from '../src/pages/Student/Quiz/quizUtils.js';

const questions = [
  { id: 'q1', type: 'mcq', text: 'س1', choices: ['أ', 'ب'] },
  { id: 'q2', type: 'essay', text: 'س2', choices: [] },
  { id: 'q3', type: 'true_false', text: 'س3', choices: ['صح', 'خطأ'] },
];

test('normalizeStartedExam preserves savedAnswers from data.savedAnswers', () => {
  const normalized = normalizeStartedExam({
    status: true,
    data: {
      remainingSeconds: 600,
      savedAnswers: [
        { questionId: 'q1', answer: 'أ' },
        { questionId: 'q2', answer: 'إجابة مقالية' },
      ],
      exam: {
        examType: 'quiz',
        questions: [
          { _id: 'q1', type: 'mcq', question: 'س1', options: ['أ', 'ب'] },
          { _id: 'q2', type: 'essay', question: 'س2' },
        ],
      },
    },
  });

  assert.equal(normalized.savedAnswers.length, 2);
  assert.deepEqual(normalized.savedAnswers[0], { questionId: 'q1', answer: 'أ' });
});

test('mergeRestoredAnswers restores server answers on another browser without redundant save', () => {
  const savedAnswers = [
    { questionId: 'q1', answer: 'أ' },
    { questionId: 'q3', answer: 'صح' },
  ];

  const result = mergeRestoredAnswers(savedAnswers, {}, questions);

  assert.deepEqual(result.merged, { q1: 'أ', q3: 'صح' });
  assert.equal(result.differsFromServer, false);
});

test('mergeRestoredAnswers overlays local draft on top of server answers and requests sync', () => {
  const savedAnswers = [{ questionId: 'q1', answer: 'أ' }];
  const localDraft = { q1: 'ب', q2: 'إجابة محلية' };

  const result = mergeRestoredAnswers(savedAnswers, localDraft, questions);

  assert.deepEqual(result.merged, { q1: 'ب', q2: 'إجابة محلية' });
  assert.equal(result.differsFromServer, true);
});

test('mergeRestoredAnswers drops question ids that are not in the exam', () => {
  const savedAnswers = [
    { questionId: 'q1', answer: 'أ' },
    { questionId: 'stale-server-q', answer: 'قديم' },
  ];
  const localDraft = {
    'stale-local-q': 'غير موجود',
  };

  const result = mergeRestoredAnswers(savedAnswers, localDraft, questions);

  assert.deepEqual(result.merged, { q1: 'أ' });
  assert.equal(result.differsFromServer, false);
});

test('mergeRestoredAnswers lets a locally cleared essay override the server and clears it in payload', () => {
  const savedAnswers = [
    { questionId: 'q1', answer: 'أ' },
    { questionId: 'q2', answer: 'نص قديم' },
  ];
  const localDraft = { q1: 'أ', q2: '' };

  const result = mergeRestoredAnswers(savedAnswers, localDraft, questions);

  assert.equal(result.merged.q2, '');
  assert.equal(result.differsFromServer, true);
  assert.deepEqual(buildSubmitPayload(questions, result.merged), {
    answers: [{ questionId: 'q1', answer: 'أ' }],
  });
});

test('mergeRestoredAnswers does not trigger save when cleared essay is already empty on server', () => {
  const savedAnswers = [{ questionId: 'q1', answer: 'أ' }];
  const localDraft = { q1: 'أ', q2: '' };

  const result = mergeRestoredAnswers(savedAnswers, localDraft, questions);

  assert.equal(result.differsFromServer, false);
});

test('isExamClosedSaveError matches time-up and already-submitted 400 responses only', () => {
  assert.equal(
    isExamClosedSaveError({
      status: false,
      statusCode: 400,
      message: 'انتهى وقت الامتحان، وسُلّمت إجاباتك المحفوظة',
    }),
    true
  );
  assert.equal(
    isExamClosedSaveError({
      status: false,
      statusCode: 400,
      message: 'لقد أديت هذا الامتحان من قبل',
    }),
    true
  );
  assert.equal(
    isExamClosedSaveError({
      status: false,
      statusCode: 400,
      message: 'يجب بدء الامتحان أولاً قبل حفظ الإجابات',
    }),
    false
  );
  assert.equal(
    isExamClosedSaveError({
      status: false,
      statusCode: 500,
      message: 'انتهى وقت الامتحان، وسُلّمت إجاباتك المحفوظة',
    }),
    false
  );
});

test('isRetryableSaveError retries network errors and 5xx, not 400s', () => {
  assert.equal(isRetryableSaveError({ status: false, message: 'Network Error' }), true);
  assert.equal(isRetryableSaveError({ status: false, statusCode: 503, message: 'Unavailable' }), true);
  assert.equal(isRetryableSaveError({ status: false, statusCode: 400, message: 'Bad Request' }), false);
  assert.equal(isRetryableSaveError({ message: 'تم حفظ الإجابات' }), false);
});
