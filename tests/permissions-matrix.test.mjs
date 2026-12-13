/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { transformSync } from 'esbuild';
import { hasPermission } from '../src/shared/auth/permissions.js';
import { teacherPreparationRedirect } from '../src/shared/navigation/preparationRoutes.js';

function loadModule(relPath, mocks) {
  const sourceUrl = new URL(relPath, import.meta.url);
  const source = readFileSync(sourceUrl, 'utf8');
  const require = createRequire(sourceUrl);
  const compiled = transformSync(source, {
    loader: relPath.endsWith('.jsx') ? 'jsx' : 'js',
    jsx: 'automatic',
    format: 'cjs',
    define: { 'import.meta.env.DEV': 'false' },
  }).code;
  const moduleObject = { exports: {} };
  const sandbox = vm.createContext({
    module: moduleObject,
    exports: moduleObject.exports,
    localStorage: mocks.localStorage,
    window: { location: { hostname: 'localhost' } },
    document: { cookie: '' },
    console,
    require: (name) => {
      if (name in mocks) return mocks[name];
      return require(name);
    },
  });
  vm.runInContext(compiled, sandbox);
  return moduleObject.exports;
}

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
  };
}

function loadSharedAuth(storage) {
  const roles = loadModule('../src/shared/auth/roles.js', { localStorage: storage });
  const session = loadModule('../src/shared/auth/session.js', {
    localStorage: storage,
    'js-cookie': { get: () => '', remove: () => {} },
    './roles': roles,
  });
  const permissions = loadModule('../src/shared/auth/permissions.js', {
    localStorage: storage,
    './session': session,
    '@/shared/auth/session': session,
    './roles': roles,
    '@/shared/auth/roles': roles,
  });
  return { roles, session, permissions };
}

function evalUsePermissions({ role, authPermissions, storedPermissions, module, operation }) {
  const storage = makeStorage(
    storedPermissions === undefined
      ? {}
      : { permissions: typeof storedPermissions === 'string' ? storedPermissions : JSON.stringify(storedPermissions) }
  );
  const { roles, session, permissions } = loadSharedAuth(storage);
  const mod = loadModule('../src/utils/hooks/usePermissions.jsx', {
    localStorage: storage,
    'react-auth-kit': {
      useAuthUser: () => () => ({
        role,
        ...(authPermissions !== undefined ? { permissions: authPermissions } : {}),
      }),
    },
    '@/shared/auth/permissions': permissions,
    '@/shared/auth/session': session,
    '@/shared/auth/roles': roles,
  });
  return mod.default(module, operation);
}

function evalRequirePermission({ role, authPermissions, storedPermissions, module, operation }) {
  const storage = makeStorage(
    storedPermissions === undefined
      ? {}
      : { permissions: typeof storedPermissions === 'string' ? storedPermissions : JSON.stringify(storedPermissions) }
  );
  const { roles, session, permissions } = loadSharedAuth(storage);
  const usePermissionsMod = loadModule('../src/utils/hooks/usePermissions.jsx', {
    localStorage: storage,
    'react-auth-kit': {
      useAuthUser: () => () => ({
        role,
        ...(authPermissions !== undefined ? { permissions: authPermissions } : {}),
      }),
    },
    '@/shared/auth/permissions': permissions,
    '@/shared/auth/session': session,
    '@/shared/auth/roles': roles,
  });
  const reqMod = loadModule('../src/components/RequirePermission.jsx', {
    localStorage: storage,
    'react-router-dom': {
      Navigate: 'Navigate',
      useLocation: () => ({ pathname: `/school/${module}`, search: '', hash: '' }),
    },
    '@/utils/hooks/usePermissions': usePermissionsMod,
    '@/shared/auth/permissions': permissions,
    '@/shared/auth/session': session,
  });
  const result = reqMod.default({ module, operation, children: 'ALLOWED' });
  return result === 'ALLOWED';
}

function evalModuleAccessRoute({ role, authPermissions, storedPermissions, module, pathname }) {
  const storage = makeStorage(
    storedPermissions === undefined
      ? {}
      : { permissions: typeof storedPermissions === 'string' ? storedPermissions : JSON.stringify(storedPermissions) }
  );
  const { roles, session, permissions } = loadSharedAuth(storage);
  const guardMod = loadModule('../src/shared/guards/ModuleAccessRoute.jsx', {
    localStorage: storage,
    'react-router-dom': {
      Navigate: 'Navigate',
      Outlet: 'Outlet',
      useLocation: () => ({ pathname, search: '', hash: '' }),
    },
    'react-auth-kit': {
      useAuthUser: () => () => ({
        role,
        ...(authPermissions !== undefined ? { permissions: authPermissions } : {}),
      }),
    },
    '@/shared/auth/permissions': permissions,
    '@/shared/auth/session': session,
    '@/shared/auth/roles': roles,
    '@/shared/navigation/preparationRoutes': { teacherPreparationRedirect },
  });
  const result = guardMod.default({ module });
  return result?.type === 'Outlet';
}

function evalSchoolDashboardQuickActions(rawPermissions) {
  const storage = makeStorage({ role: 'MANAGER', user: JSON.stringify({ role: 'MANAGER', name: 'Manager' }) });
  const { roles, session, permissions } = loadSharedAuth(storage);

  let stateIdx = 0;
  const states = [
    [{ permissions: rawPermissions, school: { name: 'School' }, metrics: {} }, () => {}],
    [false, () => {}],
    ['', () => {}],
  ];
  const muiProxy = new Proxy(
    {},
    {
      get: (_, prop) => (typeof prop === 'string' ? prop : undefined),
    }
  );
  const dashMod = loadModule('../src/pages/SchoolDashboard/SchoolDashboard.jsx', {
    localStorage: storage,
    react: {
      useState: () => states[stateIdx++] || [null, () => {}],
      useEffect: () => {},
      useCallback: (fn) => fn,
      useMemo: (fn) => fn(),
    },
    'react-router-dom': { Link: 'Link' },
    'react-auth-kit': { useAuthUser: () => () => ({ role: 'MANAGER', name: 'Manager' }) },
    '@mui/material': muiProxy,
    '@mui/icons-material': muiProxy,
    '@/components/Announcements/AnnouncementCarousel': { default: 'AnnouncementCarousel' },
    '@/components/Container/Container': { default: 'Container' },
    '@/APIs/dashboard': { fetchSchoolDashboard: async () => ({ status: true, data: {} }) },
    '@/utils/financial/financialUtils': { formatMoney: (v) => String(v) },
    '@/shared/auth/permissions': permissions,
    '@/shared/auth/session': session,
    '@/shared/auth/roles': roles,
  });

  const tree = dashMod.default();
  const quickActionLinks = [];
  const collect = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (node.props?.to && node.props?.title) {
      quickActionLinks.push(node.props.to);
    }
    if (node.props?.children) collect(node.props.children);
  };
  collect(tree);
  return quickActionLinks;
}

// =========================================================================
// 1. shared/auth/permissions.js (hasPermission)
// =========================================================================
test('shared hasPermission matrix across wildcards, manage, and module formats', () => {
  const cases = [
    [[], 'school.students.read', false],
    [null, 'school.students.read', false],
    [['*'], 'school.students.read', true],
    [['school.*'], 'school.students.create', true],
    [['platform.*'], 'platform.schools.read', true],
    [['school.students.read'], 'school.students.read', true],
    [['school.students.read'], 'school.students.create', false],
    [['school.students.manage'], 'school.students.read', true],
    [['school.students.manage'], 'school.students.create', true],
    [['school.students.manage'], 'school.students.update', true],
    [['school.students.manage'], 'school.students.delete', true],
    [['school.students.*'], 'school.students.read', true],
    [['school.students.*'], 'school.students.delete', true],
    [['school.students.*'], 'school.teachers.read', false],
    [[], '', true],
  ];

  for (const [perms, req, expected] of cases) {
    assert.equal(hasPermission(perms, req), expected, `${JSON.stringify(perms)} -> ${req}`);
  }
});

// =========================================================================
// 2. usePermissions.jsx pinned matrix
// =========================================================================
test('usePermissions matrix across roles, permission sets, aliases, and legacy objects', () => {
  const legacyObj = {
    students: { read: true, add: true, edit: false, delete: false },
    teachers: { create: true, update: true },
    classes: { manage: true },
  };

  const cases = [
    // Roles with empty permissions
    ['OWNER', [], undefined, 'students', 'read', true],
    ['OWNER', [], undefined, 'students', 'add', true],
    ['OWNER', [], undefined, 'preparation', 'read', true],
    ['OWNER', [], undefined, 'preparation', 'add', false],
    ['OWNER', [], undefined, 'preparation', 'edit', false],
    ['OWNER', [], undefined, 'preparation', 'review', true],
    ['SUPERVISOR', [], undefined, 'students', 'delete', true],
    ['SUPERVISOR', [], undefined, 'exams', 'create', false],
    ['MANAGER', [], undefined, 'students', 'read', false],
    ['TEACHER', [], undefined, 'students', 'read', false],
    ['STAFF', [], undefined, 'students', 'read', false],
    ['STUDENT', [], undefined, 'students', 'read', false],
    ['SUPER_ADMIN', ['*'], ['*'], 'students', 'read', false],

    // Wildcards for non-owner roles
    ['MANAGER', ['*'], undefined, 'students', 'read', true],
    ['MANAGER', ['*'], undefined, 'students', 'add', true],
    ['MANAGER', ['*'], undefined, 'preparation', 'add', false],
    ['MANAGER', ['*'], undefined, 'preparation', 'review', true],
    ['MANAGER', ['school.*'], undefined, 'students', 'edit', true],
    ['TEACHER', ['*'], undefined, 'preparation', 'add', true],
    ['TEACHER', ['*'], undefined, 'preparation', 'review', false],

    // Flat permission strings & aliases
    ['MANAGER', ['school.students.read'], undefined, 'students', 'read', true],
    ['MANAGER', ['school.students.read'], undefined, 'students', 'view', false],
    ['MANAGER', ['school.students.read'], undefined, 'students', 'add', false],
    ['MANAGER', ['school.students.create'], undefined, 'students', 'add', true],
    ['MANAGER', ['school.students.create'], undefined, 'students', 'create', true],
    ['MANAGER', ['school.students.update'], undefined, 'students', 'edit', true],
    ['MANAGER', ['school.students.update'], undefined, 'students', 'update', true],
    ['MANAGER', ['school.students.manage'], undefined, 'students', 'read', true],
    ['MANAGER', ['school.students.manage'], undefined, 'students', 'add', true],
    ['MANAGER', ['school.students.manage'], undefined, 'students', 'edit', true],
    ['MANAGER', ['school.students.manage'], undefined, 'students', 'delete', true],
    ['MANAGER', ['school.students.*'], undefined, 'students', 'read', false],
    ['MANAGER', ['school.preparation.update'], undefined, 'preparation', 'edit', false],
    ['MANAGER', ['school.preparation.update'], undefined, 'preparation', 'review', true],
    ['STAFF', ['school.students.read'], undefined, 'students', 'read', true],
    ['STUDENT', ['school.students.read'], undefined, 'students', 'read', true],

    // Stored permissions fallback when authPermissions is empty
    ['MANAGER', [], ['school.students.read'], 'students', 'read', true],

    // Legacy object format
    ['MANAGER', legacyObj, undefined, 'students', 'read', true],
    ['MANAGER', legacyObj, undefined, 'students', 'add', true],
    ['MANAGER', legacyObj, undefined, 'students', 'create', true],
    ['MANAGER', legacyObj, undefined, 'students', 'edit', false],
    ['MANAGER', legacyObj, undefined, 'teachers', 'add', true],
    ['MANAGER', legacyObj, undefined, 'teachers', 'edit', true],
    ['MANAGER', legacyObj, undefined, 'classes', 'read', false],
  ];

  for (const [role, authPermissions, storedPermissions, module, operation, expected] of cases) {
    assert.equal(
      evalUsePermissions({ role, authPermissions, storedPermissions, module, operation }),
      expected,
      `usePermissions(${role}, ${JSON.stringify(authPermissions)}, stored=${JSON.stringify(storedPermissions)}, ${module}.${operation})`
    );
  }
});

// =========================================================================
// 3. RequirePermission.jsx pinned matrix
// =========================================================================
test('RequirePermission matrix preserves hook + stored fallback behavior', () => {
  const cases = [
    ['OWNER', [], [], 'students', 'read', true],
    ['SUPERVISOR', [], [], 'students', 'edit', true],
    ['MANAGER', [], [], 'students', 'read', false],
    ['MANAGER', ['*'], [], 'students', 'add', true],
    ['MANAGER', ['school.*'], [], 'students', 'edit', true],
    ['MANAGER', ['school.students.read'], [], 'students', 'read', true],
    ['MANAGER', ['school.students.create'], [], 'students', 'add', true],
    ['MANAGER', ['school.students.update'], [], 'students', 'edit', true],
    ['MANAGER', ['school.students.manage'], [], 'students', 'delete', true],
    ['MANAGER', ['school.students.*'], [], 'students', 'read', false],
    // Stored fallback overrides stale auth state
    ['MANAGER', ['school.teachers.read'], ['school.students.create'], 'students', 'add', true],
    ['MANAGER', ['school.teachers.read'], ['school.students.manage'], 'students', 'read', false],
    ['MANAGER', ['school.teachers.read'], ['school.*'], 'students', 'read', true],
    ['TEACHER', [], ['school.students.read'], 'students', 'read', true],
    ['STAFF', [], [], 'students', 'read', false],
    ['STUDENT', [], [], 'students', 'read', false],
  ];

  for (const [role, authPermissions, storedPermissions, module, operation, expected] of cases) {
    assert.equal(
      evalRequirePermission({ role, authPermissions, storedPermissions, module, operation }),
      expected,
      `RequirePermission(${role}, ${JSON.stringify(authPermissions)}, stored=${JSON.stringify(storedPermissions)}, ${module}.${operation})`
    );
  }
});

// =========================================================================
// 4. ModuleAccessRoute.jsx pinned matrix
// =========================================================================
test('ModuleAccessRoute matrix across roles, path-derived operations, and formats', () => {
  const legacyObj = {
    students: { read: true, add: true, edit: false },
    classes: { manage: true },
    school: { subjects: { edit: true } },
  };

  const cases = [
    ['OWNER', [], [], 'students', '/users/students', true],
    ['OWNER', [], [], 'managers', '/school/managers', true],
    ['SUPERVISOR', [], [], 'students', '/users/students', true],
    ['SUPERVISOR', [], [], 'managers', '/school/managers', false],
    ['MANAGER', ['*'], [], 'managers', '/school/managers', false],
    ['MANAGER', [], [], 'students', '/users/students', false],
    ['MANAGER', ['*'], [], 'students', '/users/students/add', true],
    ['MANAGER', ['school.*'], [], 'students', '/users/students/edit/1', true],
    ['MANAGER', ['school.students.read'], [], 'students', '/users/students', true],
    ['MANAGER', ['school.students.read'], [], 'students', '/users/students/add', false],
    ['MANAGER', ['school.students.create'], [], 'students', '/users/students/add', true],
    ['MANAGER', ['school.students.update'], [], 'students', '/users/students/edit/1', true],
    ['MANAGER', ['school.students.manage'], [], 'students', '/users/students/add', true],
    ['MANAGER', ['school.students.*'], [], 'students', '/users/students', false],
    ['MANAGER', [], ['school.students.read'], 'students', '/users/students', true],
    ['MANAGER', legacyObj, [], 'students', '/users/students', true],
    ['MANAGER', legacyObj, [], 'students', '/users/students/add', true],
    ['MANAGER', legacyObj, [], 'students', '/users/students/edit/1', false],
    ['MANAGER', legacyObj, [], 'classes', '/school/classes/edit/1', true],
    ['MANAGER', legacyObj, [], 'subjects', '/school/subjects/edit/1', true],
    ['TEACHER', ['*'], [], 'students', '/users/students', false],
    ['STAFF', ['*'], [], 'students', '/users/students', false],
    ['STUDENT', ['*'], [], 'students', '/users/students', false],
  ];

  for (const [role, authPermissions, storedPermissions, module, pathname, expected] of cases) {
    assert.equal(
      evalModuleAccessRoute({ role, authPermissions, storedPermissions, module, pathname }),
      expected,
      `ModuleAccessRoute(${role}, ${JSON.stringify(authPermissions)}, ${module}, ${pathname})`
    );
  }
});

// =========================================================================
// 5. SchoolDashboard.jsx pinned matrix (manager quick actions)
// =========================================================================
test('SchoolDashboard manager quick actions matrix across wildcards, manage, and aliases', () => {
  const cases = [
    [[], []],
    [['*'], ['/users/students', '/users/students/add', '/users/teachers', '/users/teachers/add', '/school/classes', '/school/subjects', '/school/exams', '/school/attendance']],
    [['school.*'], ['/users/students', '/users/students/add', '/users/teachers', '/users/teachers/add', '/school/classes', '/school/subjects', '/school/exams', '/school/attendance']],
    [['school.students.read'], ['/users/students']],
    [['school.students.view'], ['/users/students']],
    [['school.students.add'], ['/users/students/add']],
    [['school.students.create'], ['/users/students/add']],
    [['school.students.manage'], ['/users/students', '/users/students/add']],
    [['school.students.*'], []],
  ];

  for (const [perms, expectedLinks] of cases) {
    assert.deepEqual(
      evalSchoolDashboardQuickActions(perms),
      expectedLinks,
      `SchoolDashboard(${JSON.stringify(perms)})`
    );
  }
});
