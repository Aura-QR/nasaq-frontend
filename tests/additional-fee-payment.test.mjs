import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const profileHook = source('../src/pages/Financials/StudentsFees/useStudentFeesProfile.js');
const profileLogic = source('../src/pages/Financials/StudentsFees/studentFeesProfile.logic.js');
const year = /const academicYearId =\s*([^;]+);/.exec(profileHook)[1];
const idOf = /export const idOf = (\(value\) => \{[\s\S]*?\n\});/.exec(profileLogic)[1];
const handler = /const handleAdditionalFeePayment =\s*([\s\S]*?\n {2}\});/.exec(profileHook)[1];
const api = source('../src/APIs/financials/additionalFees.js');
const endpoint = /const ENDPOINT = ([^;]+);/.exec(api)[1];
const payment = /export const payAdditionalFee = ([\s\S]*?\n\});/.exec(api)[1];

async function pay(recordYear, requestedYear) {
  const records = {
    historical: { feeId: 'old-fee', paid: 0 },
    current: { feeId: 'new-fee', paid: 0 },
  };
  const selectedYear = requestedYear || 'current';
  const selectedAdditionalFee = { feeId: records[selectedYear].feeId, remaining: 100 };
  const requests = [];
  const refreshes = [];
  const errors = [];
  const client = {
    async post(url, body) {
      requests.push({ url, body });
      const record = records[body.academicYearId || 'current'];
      if (url !== '/financial/additional-fees/' + record.feeId + '/pay/synthetic-student') {
        return { data: { status: false } };
      }
      record.paid += body.amount;
      return { data: { status: true } };
    },
  };
  const payAdditionalFee = new Function('api', 'apiError',
    'const ENDPOINT = ' + endpoint + '; return ' + payment)(client, (error) => { throw error; });
  const submit = new Function('financialRecord', 'requestedAcademicYearId', 'cls', 'studentId',
    'selectedAdditionalFee', 'permissions', 'toast', 'payAdditionalFee',
    'setAdditionalPayLoading', 'setAdditionalPayOpen', 'setSelectedAdditionalFee', 'refetch',
    'const idOf = ' + idOf + '; const academicYearId = ' + year + '; return ' + handler)(
    { academicYearId: { _id: recordYear } }, requestedYear, { academicYearId: 'current' },
    'synthetic-student', selectedAdditionalFee, { edit: true },
    { success() {}, error(message) { errors.push(message); } }, payAdditionalFee,
    () => {}, () => {}, () => {}, () => { refreshes.push(selectedYear); });
  await submit({ amount: '100', paidAt: '2026-12-09', notes: 'Synthetic payment' });
  return { records, requests, refreshes, errors };
}

test('additional fee payment and refresh stay on the displayed year', async () => {
  for (const year of ['historical', 'current']) {
    const other = year === 'historical' ? 'current' : 'historical';
    const result = await pay(year, year === 'historical' ? year : '');
    assert.deepEqual(result.requests, [{
      url: '/financial/additional-fees/' + result.records[year].feeId + '/pay/synthetic-student',
      body: { academicYearId: year, amount: 100, paidAt: '2026-12-09', notes: 'Synthetic payment' },
    }]);
    assert.deepEqual(result.refreshes, [year]);
    assert.equal(result.records[year].paid, 100);
    assert.equal(result.records[other].paid, 0);
  }
});

test('a historical URL cannot pay against a different displayed record', async () => {
  const result = await pay('current', 'historical');
  assert.equal(result.errors.length, 1);
  assert.deepEqual(result.requests, []);
});
