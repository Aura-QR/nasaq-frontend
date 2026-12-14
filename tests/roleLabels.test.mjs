import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRoleLabel } from '../src/shared/auth/roleLabels.js';
import { roleLabel } from '../src/pages/School/PersonnelAttendance/attendanceAdmin.logic.js';
import { adminRoleLabel } from '../src/pages/School/Duty/coverageBoard.logic.js';
const expected = { OWNER: 'مالك المدرسة', SUPERVISOR: 'مدير المدرسة', MANAGER: 'مساعد إداري', TEACHER: 'معلم', STUDENT: 'طالب', STAFF: 'موظف خدمات', SUPER_ADMIN: 'مدير المنصة' };
for (const [role, label] of Object.entries(expected)) {
  test(role, () => { assert.equal(getRoleLabel(role), label); assert.equal(getRoleLabel(role.toLowerCase()), label); });
}
test('unknown and empty roles', () => { for (const role of ['UNKNOWN', '', null, undefined]) assert.equal(getRoleLabel(role), ''); });
test('attendance labels', () => { assert.equal(roleLabel('SUPERVISOR'), expected.SUPERVISOR); assert.equal(roleLabel('MANAGER'), expected.MANAGER); assert.equal(roleLabel('STAFF', 'حارس'), 'حارس'); assert.equal(roleLabel('STAFF'), expected.STAFF); assert.equal(roleLabel('UNKNOWN'), '—'); });
test('coverage labels', () => { assert.equal(adminRoleLabel('SUPERVISOR'), expected.SUPERVISOR); assert.equal(adminRoleLabel('MANAGER'), expected.MANAGER); assert.equal(adminRoleLabel('UNKNOWN'), ''); });
