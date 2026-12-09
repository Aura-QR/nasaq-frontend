/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acknowledgeDraft,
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

const pendingEdit = (value, revision = 'one') => ({ value, revision });

test('resume uses newer server values and ignores an unversioned browser cache', () => {
  const server = [{ questionId: 'q1', answer: 'ب' }];
  assert.deepEqual(mergeRestoredAnswers(server, { q1: 'أ', q2: 'نص قديم' }, questions), {
    merged: { q1: 'ب' },
    pending: {},
  });
});

test('resume overlays only pending edits and builds a full replacement payload', () => {
  const server = [{ questionId: 'q1', answer: 'ب' }];
  const local = { q2: pendingEdit('إجابة محلية'), removedQuestion: pendingEdit('قديم') };
  const { merged, pending } = mergeRestoredAnswers(server, local, questions);

  assert.deepEqual(pending, { q2: local.q2 });
  assert.deepEqual(buildSubmitPayload(questions, merged), {
    answers: [
      { questionId: 'q1', answer: 'ب' },
      { questionId: 'q2', answer: 'إجابة محلية' },
    ],
  });
});

test('resume preserves a pending clear and omits the essay from the replacement payload', () => {
  const server = [
    { questionId: 'q1', answer: 'أ' },
    { questionId: 'q2', answer: 'نص قديم' },
  ];
  const local = { q2: pendingEdit('') };
  const { merged, pending } = mergeRestoredAnswers(server, local, questions);

  assert.deepEqual(pending, local);
  assert.equal(merged.q2, '');
  assert.deepEqual(buildSubmitPayload(questions, merged), {
    answers: [{ questionId: 'q1', answer: 'أ' }],
  });
});

test('resume has no pending save when the server already contains every edit', () => {
  const server = [{ questionId: 'q1', answer: 'أ' }];
  const local = { q1: pendingEdit('أ'), q2: pendingEdit('') };
  assert.deepEqual(mergeRestoredAnswers(server, local, questions).pending, {});
});

test('acknowledgement keeps later edits even when the answer text matches', () => {
  const sent = { q1: pendingEdit('أ'), q2: pendingEdit('نص') };
  const later = { q1: pendingEdit('أ', 'three'), q3: pendingEdit('صح', 'four') };
  assert.deepEqual(acknowledgeDraft({ ...sent, ...later }, sent), later);
  assert.deepEqual(acknowledgeDraft(sent, sent), {});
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
