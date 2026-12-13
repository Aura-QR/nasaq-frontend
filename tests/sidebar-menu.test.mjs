/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { transformSync } from 'esbuild';
import { evaluateUserPermissions } from '../src/shared/auth/permissions.js';
import * as sharedRoles from '../src/shared/auth/roles.js';

const require = createRequire(import.meta.url);
const SIDEBAR_DIR = path.resolve(new URL('../src/components/Sidebar', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

function renderSidebarMenu({ role, permissions = [], gradingSystem = 'flexible' }) {
  const muiIconsProxy = new Proxy(
    {},
    {
      get(_target, prop) {
        return typeof prop === 'string' ? prop : undefined;
      },
    }
  );

  const localModuleCache = new Map();

  function loadLocalModule(filePath) {
    if (localModuleCache.has(filePath)) return localModuleCache.get(filePath);
    const source = readFileSync(filePath, 'utf8');
    const loader = filePath.endsWith('.jsx') ? 'jsx' : 'js';
    const { code } = transformSync(source, {
      loader,
      jsx: 'automatic',
      format: 'cjs',
      define: { 'import.meta.env.DEV': 'false' },
    });
    const moduleObject = { exports: {} };
    localModuleCache.set(filePath, moduleObject.exports);
    const sandbox = vm.createContext({
      module: moduleObject,
      exports: moduleObject.exports,
      window: { innerWidth: 1280, location: { hostname: 'localhost' } },
      localStorage: { getItem: () => null, removeItem: () => {} },
      require: (specifier) => resolveModule(specifier, path.dirname(filePath)),
    });
    vm.runInContext(code, sandbox);
    localModuleCache.set(filePath, moduleObject.exports);
    return moduleObject.exports;
  }

  function resolveModule(name, fromDir) {
    if (name.endsWith('.scss') || name.endsWith('.css')) return {};
    if (name.startsWith('@/images/')) return name;
    if (name.startsWith('@/icons/')) return name;
    if (name === '@mui/icons-material') return muiIconsProxy;
    if (name === '@mui/material') {
      return { Collapse: 'Collapse', Stack: 'Stack', Typography: 'Typography' };
    }
    if (name === 'react') {
      return {
        useEffect: () => {},
        useMemo: (fn) => fn(),
        useRef: (initial) => ({ current: initial }),
        useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
      };
    }
    if (name === 'react-router-dom') {
      return {
        NavLink: 'NavLink',
        useLocation: () => ({ pathname: '/' }),
        useNavigate: () => () => {},
      };
    }
    if (name === 'react-auth-kit') {
      return {
        useAuthUser: () => () => ({ role, permissions, fullName: 'مستخدم تجريبي' }),
        useSignOut: () => () => {},
      };
    }
    if (name === 'react-toastify') return { toast: { info: () => {} } };
    if (name === 'js-cookie') return { __esModule: true, default: { remove: () => {} }, remove: () => {} };
    if (name === '../HoverLottie') return { __esModule: true, default: 'HoverLottie' };
    if (name === '../Notifications/NotificationBell') return { __esModule: true, default: 'NotificationBell' };
    if (name === '@/utils/hooks/useGradingSystem') {
      return { __esModule: true, default: () => gradingSystem };
    }
    if (name === '@/utils/hooks/usePermissions') {
      return {
        __esModule: true,
        default: (module, operation) =>
          evaluateUserPermissions({
            role,
            authPermissions: permissions,
            storedPermissions: [],
            module,
            operation,
          }),
      };
    }
    if (name === '@/shared/auth/roles') return sharedRoles;
    if (name === '@/shared/auth/permissions') return { evaluateUserPermissions };
    if (name.startsWith('./') || name.startsWith('../')) {
      const base = path.resolve(fromDir, name);
      for (const candidate of [base, `${base}.js`, `${base}.jsx`]) {
        try {
          readFileSync(candidate);
          return loadLocalModule(candidate);
        } catch {
          // try next extension
        }
      }
    }
    return require(name);
  }

  const Sidebar = loadLocalModule(path.join(SIDEBAR_DIR, 'Sidebar.jsx')).default;
  const tree = Sidebar({ active: true, setActive: () => {} });

  const categories = [];
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (node.props?.category?.title && Array.isArray(node.props?.category?.items)) {
      const cat = node.props.category;
      const visibleItems = cat.items
        .filter((item) => item.show)
        .map((item) => ({
          name: item.name,
          to: item.to,
          iconType: item.iconType || 'lottie',
          icon: item.iconType === 'mui' ? item.Icon : item.icon,
        }));
      if (visibleItems.length > 0) {
        categories.push({ title: cat.title, items: visibleItems });
      }
      return;
    }
    walk(node.props?.children);
  }
  walk(tree);
  return JSON.parse(JSON.stringify(categories));
}

const simplify = (categories) =>
  categories.map((c) => [c.title, c.items.map((i) => `${i.name} -> ${i.to}`)]);

test('STAFF sidebar shows only personal attendance links even with wildcard permissions', () => {
  const menu = renderSidebarMenu({ role: 'STAFF', permissions: ['*'] });
  assert.deepEqual(menu, [
    {
      title: 'الحضور',
      items: [
        { name: 'حضوري', to: '/staff-attendance', iconType: 'mui', icon: 'HowToRegRounded' },
        { name: 'استئذاناتي', to: '/staff-leave-requests', iconType: 'mui', icon: 'EventBusyRounded' },
        { name: 'أعذار الغياب', to: '/staff-absence-excuses', iconType: 'mui', icon: 'EventBusyRounded' },
      ],
    },
  ]);
});

test('TEACHER sidebar (flexible) matches exact categories, labels, paths, and icons', () => {
  const menu = renderSidebarMenu({ role: 'TEACHER', permissions: ['*'], gradingSystem: 'flexible' });
  assert.deepEqual(menu, [
    {
      title: 'الرئيسية',
      items: [
        { name: 'لوحة التحكم', to: '/teacher/dashboard', iconType: 'mui', icon: 'DashboardRounded' },
        { name: 'جدولي الدراسي', to: '/teacher/schedule', iconType: 'lottie', icon: '@/icons/schedule.json' },
        { name: 'فصولي وطلابي', to: '/teacher/classes', iconType: 'mui', icon: 'GroupsRounded' },
      ],
    },
    {
      title: 'التقييم والاختبارات',
      items: [
        { name: 'اختباراتي', to: '/teacher/exams', iconType: 'lottie', icon: '@/icons/exams.json' },
        { name: 'تصحيح الاختبارات', to: '/teacher/grading/exams', iconType: 'mui', icon: 'FactCheckRounded' },
        { name: 'تسليمات الواجبات', to: '/teacher/homework-submissions', iconType: 'mui', icon: 'TaskAltRounded' },
        { name: 'مشروعاتي', to: '/teacher/projects', iconType: 'lottie', icon: '@/icons/projects.json' },
        { name: 'تصحيح المشروعات', to: '/teacher/grading/projects', iconType: 'mui', icon: 'AssignmentTurnedInRounded' },
      ],
    },
    {
      title: 'الخدمات والمتابعة',
      items: [
        { name: 'حضور الطلاب', to: '/teacher/attendance', iconType: 'mui', icon: 'HowToRegRounded' },
        { name: 'سجل الفصل', to: '/teacher/class-record', iconType: 'mui', icon: 'TableChartRounded' },
        { name: 'تسجيل حضوري', to: '/teacher/check-in', iconType: 'mui', icon: 'HowToRegRounded' },
        { name: 'ملاحظات على حصصي', to: '/teacher/observations', iconType: 'mui', icon: 'RateReviewRounded' },
        { name: 'الاستئذان والاحتياطي', to: '/teacher/duty', iconType: 'mui', icon: 'EventBusyRounded' },
        { name: 'تحضيراتي', to: '/teacher/preparations', iconType: 'lottie', icon: '@/icons/preparation.json' },
        { name: 'المكتبة', to: '/teacher/library', iconType: 'lottie', icon: '@/icons/books.json' },
      ],
    },
    {
      title: 'الحساب',
      items: [
        { name: 'حسابي', to: '/teacher/profile', iconType: 'mui', icon: 'AccountCircleRounded' },
      ],
    },
  ]);
});

test('TEACHER sidebar (ministry) prepends السجل السنوي in التقييم والاختبارات', () => {
  const menu = renderSidebarMenu({ role: 'TEACHER', gradingSystem: 'ministry' });
  const evalCategory = menu.find((c) => c.title === 'التقييم والاختبارات');
  assert.deepEqual(evalCategory.items[0], {
    name: 'السجل السنوي',
    to: '/teacher/grade-register',
    iconType: 'mui',
    icon: 'FactCheckRounded',
  });
});

test('OWNER sidebar (flexible) matches exact full menu order, labels, paths, and icons', () => {
  const menu = renderSidebarMenu({ role: 'OWNER', gradingSystem: 'flexible' });
  assert.deepEqual(simplify(menu), [
    ['الرئيسية', [
      'لوحة التحكم -> /school/dashboard',
      'الإعلانات -> /school/announcements',
    ]],
    ['الأفراد', [
      'إدارة الطلاب -> /users/students',
      'إحصائيات الطلاب -> /users/students/statistics',
      'وثائق الإقامة -> /users/students/residency-documents',
      'إدارة المعلمين -> /users/teachers',
      'المديرون والمساعدون -> /school/managers',
      'موظفو الخدمات -> /school/staff-members',
    ]],
    ['الإدارة الأكاديمية', [
      'السنوات الدراسية -> /school/academic-years',
      'ترقية الطلاب -> /school/student-promotion',
      'إدارة الترمات -> /school/terms',
      'إدارة المراحل -> /school/stages',
      'إدارة الصفوف -> /school/grade-levels',
      'إدارة المواد -> /school/subjects',
      'عروض المواد -> /subject-offerings',
      'المناهج والدروس -> /school/curriculum',
      'إدارة الفصول -> /school/classes',
      'إدارة الحصص -> /school/lectures',
      'أوقات المعلمين -> /school/teacher-constraints',
    ]],
    ['إعدادات النظام', [
      'إعدادات المدرسة -> /school/settings',
      'طلب حذف المدرسة بالكامل -> /school/delete-request',
    ]],
    ['التقييم والاختبارات', [
      'توزيع الدرجات -> /school/gradesCriteria',
      'إدارة الاختبارات -> /school/exams',
      'إدارة المشروعات -> /school/projects',
    ]],
    ['الخدمات والمتابعة', [
      'إدارة حضور الطلاب -> /school/attendance',
      'أعذار الغياب -> /school/absence-excuses',
      'استئذان الطلاب -> /school/early-leaves',
      'سجل الفصل -> /school/class-record',
      'التعليم عن بُعد -> /school/remote-learning',
      'إحصائيات المنصة -> /school/platform-stats',
      'حضور المعلمين -> /school/teacher-attendance',
      'أعذار التأخير -> /school/late-reasons',
      'أعذار غياب المعلمين -> /school/teacher-absence-excuses',
      'جولة الفصول -> /school/class-round',
      'سجل ملاحظات الحصص -> /school/lesson-observations',
      'حضور الموظفين -> /school/staff-attendance',
      'أعذار تأخير الموظفين -> /school/staff-late-reasons',
      'استئذانات الموظفين -> /school/staff-leave-requests',
      'أعذار غياب الموظفين -> /school/staff-absence-excuses',
      'الانتظار والمناوبة -> /school/duty',
      'طلبات الاستئذان -> /school/leave-requests',
      'تقرير الانتظار -> /school/cover-report',
      'سجل المتابعة اليومي -> /school/daily-tracking',
      'إدارة التحضير -> /school/preparation',
      'إدارة المكتبة -> /school/library',
    ]],
    ['الماليات والحسابات', [
      'السجلات المالية -> /financial/all-records',
      'مصاريف الطلاب -> /financial/records',
      'الباص -> /financial/bus',
      'الرحلات -> /financial/trips',
      'الرسوم الإضافية -> /financial/additional-fees',
      'إعدادات الرسوم -> /financial/fee-configs',
      'خطط التقسيط -> /financial/installment-plans',
      'الخصومات -> /financial/discounts',
      'البنود بالقطعة -> /financial/fee-items',
    ]],
    ['المصروفات', [
      'المصروفات -> /expenses',
      'تصنيفات المصروفات -> /expenses/categories',
    ]],
  ]);
});

test('OWNER sidebar (ministry) swaps توزيع الدرجات for السجل السنوي', () => {
  const menu = renderSidebarMenu({ role: 'OWNER', gradingSystem: 'ministry' });
  const evalCategory = menu.find((c) => c.title === 'التقييم والاختبارات');
  assert.deepEqual(
    evalCategory.items.map((i) => `${i.name} -> ${i.to}`),
    [
      'السجل السنوي -> /school/grade-register',
      'إدارة الاختبارات -> /school/exams',
      'إدارة المشروعات -> /school/projects',
    ]
  );
});

test('SUPERVISOR sidebar excludes curriculum and delete-request, includes personal attendance and cover', () => {
  const menu = renderSidebarMenu({ role: 'SUPERVISOR', gradingSystem: 'flexible' });
  const allPaths = menu.flatMap((c) => c.items.map((i) => i.to));
  assert.ok(!allPaths.includes('/school/curriculum'));
  assert.ok(!allPaths.includes('/school/delete-request'));
  assert.ok(allPaths.includes('/school/managers'));
  assert.ok(allPaths.includes('/school/academic-years'));
  assert.ok(allPaths.includes('/staff-attendance'));
  assert.ok(allPaths.includes('/staff-leave-requests'));
  assert.ok(allPaths.includes('/staff-absence-excuses'));
  assert.ok(allPaths.includes('/school/my-cover'));
});

test('MANAGER sidebar with empty permissions shows only dashboard and personal links', () => {
  const menu = renderSidebarMenu({ role: 'MANAGER', permissions: [], gradingSystem: 'flexible' });
  assert.deepEqual(simplify(menu), [
    ['الرئيسية', ['لوحة التحكم -> /school/dashboard']],
    ['الخدمات والمتابعة', [
      'حضوري -> /staff-attendance',
      'استئذاناتي -> /staff-leave-requests',
      'أعذار الغياب -> /staff-absence-excuses',
      'حصص الاحتياط -> /school/my-cover',
    ]],
  ]);
});

test('MANAGER sidebar with granular permissions reveals exact matching items', () => {
  const cases = [
    {
      permissions: ['school.announcements.read'],
      expectedIncluded: ['/school/announcements'],
      expectedExcluded: ['/users/students', '/school/curriculum'],
    },
    {
      permissions: ['school.subjectOfferings.read'],
      expectedIncluded: ['/subject-offerings'],
      expectedExcluded: ['/school/subjects'],
    },
    {
      permissions: ['school.subjects.read'],
      expectedIncluded: ['/school/subjects', '/subject-offerings'],
      expectedExcluded: ['/school/classes'],
    },
    {
      permissions: ['school.curriculum.read'],
      expectedIncluded: ['/school/curriculum'],
      expectedExcluded: ['/school/academic-years'],
    },
    {
      permissions: ['school.lectures.read'],
      expectedIncluded: ['/school/lectures', '/school/remote-learning', '/school/platform-stats'],
      expectedExcluded: ['/school/teacher-constraints'],
    },
    {
      permissions: ['school.lectures.read', 'school.teachers.read'],
      expectedIncluded: ['/school/lectures', '/users/teachers', '/school/teacher-constraints'],
      expectedExcluded: [],
    },
    {
      permissions: ['school.preparation.read'],
      expectedIncluded: ['/school/platform-stats', '/school/preparation'],
      expectedExcluded: ['/school/remote-learning'],
    },
    {
      permissions: ['school.attendance.read'],
      expectedIncluded: ['/school/attendance', '/school/absence-excuses', '/school/class-record'],
      expectedExcluded: ['/school/early-leaves'],
    },
    {
      permissions: ['school.attendance.read', 'school.attendance.update'],
      expectedIncluded: ['/school/attendance', '/school/early-leaves'],
      expectedExcluded: [],
    },
    {
      permissions: ['school.schoolSettings.read'],
      expectedIncluded: ['/school/settings'],
      expectedExcluded: ['/school/delete-request'],
    },
    {
      permissions: ['school.financial.read'],
      expectedIncluded: ['/financial/all-records', '/financial/fee-items'],
      expectedExcluded: ['/expenses'],
    },
    {
      permissions: ['school.expenses.read'],
      expectedIncluded: ['/expenses', '/expenses/categories'],
      expectedExcluded: ['/financial/records'],
    },
  ];

  for (const { permissions, expectedIncluded, expectedExcluded } of cases) {
    const paths = renderSidebarMenu({ role: 'MANAGER', permissions }).flatMap((c) =>
      c.items.map((i) => i.to)
    );
    for (const p of expectedIncluded) {
      assert.ok(paths.includes(p), `Expected ${p} for ${permissions.join(',')}`);
    }
    for (const p of expectedExcluded) {
      assert.ok(!paths.includes(p), `Did not expect ${p} for ${permissions.join(',')}`);
    }
  }
});

test('MANAGER sidebar with wildcard still hides OWNER/SUPERVISOR-only items', () => {
  const paths = renderSidebarMenu({ role: 'MANAGER', permissions: ['*'] }).flatMap((c) =>
    c.items.map((i) => i.to)
  );
  for (const forbidden of [
    '/school/managers',
    '/school/staff-members',
    '/school/academic-years',
    '/school/student-promotion',
    '/school/terms',
    '/school/delete-request',
  ]) {
    assert.ok(!paths.includes(forbidden), `MANAGER must not see ${forbidden}`);
  }
  assert.ok(paths.includes('/school/curriculum'));
  assert.ok(paths.includes('/school/settings'));
  assert.ok(paths.includes('/school/early-leaves'));
});
