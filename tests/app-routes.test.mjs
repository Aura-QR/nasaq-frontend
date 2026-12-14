/* eslint-env node */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { transformSync } from 'esbuild';
import * as sharedRoles from '../src/shared/auth/roles.js';

const require = createRequire(import.meta.url);
const SRC_DIR = path.resolve(new URL('../src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

function collectAppRoutes() {
  const cache = new Map();

  function loadFile(filePath) {
    if (cache.has(filePath)) return cache.get(filePath);
    const source = readFileSync(filePath, 'utf8');
    // Replace dynamic import(...) inside lazy(() => import("...")) so Node doesn't execute dynamic imports.
    const sanitized = source.replace(
      /lazy\(\s*\(\)\s*=>\s*import\(\s*["']([^"']+)["']\s*\)\s*\)/g,
      (_, spec) => `"LAZY:${spec}"`
    );
    const { code } = transformSync(sanitized, {
      loader: filePath.endsWith('.jsx') ? 'jsx' : 'js',
      jsx: 'automatic',
      format: 'cjs',
      define: { 'import.meta.env.DEV': 'false' },
    });
    const moduleObject = { exports: {} };
    cache.set(filePath, moduleObject.exports);
    const sandbox = vm.createContext({
      module: moduleObject,
      exports: moduleObject.exports,
      require: (spec) => resolveSpec(spec, path.dirname(filePath)),
    });
    vm.runInContext(code, sandbox);
    cache.set(filePath, moduleObject.exports);
    return moduleObject.exports;
  }

  function resolveSpec(spec, fromDir) {
    if (spec === 'react') {
      return { Suspense: 'Suspense', lazy: (fn) => fn() };
    }
    if (spec === 'react-router-dom') {
      return {
        Navigate: 'Navigate',
        Route: 'Route',
        Routes: 'Routes',
        useLocation: () => ({ pathname: '/' }),
      };
    }
    if (spec === 'react-auth-kit') {
      return { RequireAuth: 'RequireAuth' };
    }
    if (spec === '@/shared/auth/roles') return sharedRoles;
    if (spec === '@/components/Loading') return { __esModule: true, default: 'Loading' };
    if (spec === '@/utils/hooks/usePermissions') return { __esModule: true, default: () => false };
    if (spec === '@/shared/guards/AuthenticatedRoute') return { __esModule: true, default: 'AuthenticatedRoute' };
    if (spec === '@/shared/guards/GuestRoute') return { __esModule: true, default: 'GuestRoute' };
    if (spec === '@/shared/guards/RoleRoute') return { __esModule: true, default: 'RoleRoute' };
    if (spec === '@/shared/guards/ModuleAccessRoute') return { __esModule: true, default: 'ModuleAccessRoute' };
    if (spec === '@/components/RequirePermission') return { __esModule: true, default: 'RequirePermission' };
    if (spec === '@/routes') return { appRoutes: { type: 'APP_ROUTES_PLACEHOLDER', props: {} } };

    let base = null;
    if (spec.startsWith('@/')) {
      base = path.resolve(SRC_DIR, spec.slice(2));
    } else if (spec.startsWith('./') || spec.startsWith('../')) {
      base = path.resolve(fromDir, spec);
    }
    if (base) {
      for (const candidate of [base, `${base}.js`, `${base}.jsx`, path.join(base, 'index.jsx'), path.join(base, 'index.js')]) {
        try {
          readFileSync(candidate);
          return loadFile(candidate);
        } catch {
          // continue
        }
      }
    }
    return require(spec);
  }

  const AppRouter = loadFile(path.join(SRC_DIR, 'app', 'AppRouter.jsx')).default;
  const tree = AppRouter();

  const entries = [];

  function describeElement(el) {
    if (!el || typeof el !== 'object') return String(el);
    const typeName = typeof el.type === 'function' ? el.type.name || 'Fn' : String(el.type);
    if (typeName === 'Navigate') return `Navigate(${el.props?.to})`;
    if (typeName === 'RequirePermission') {
      return `RequirePermission(${el.props?.module}:${el.props?.operation})->${describeElement(el.props?.children)}`;
    }
    if (typeName === 'RemoteLearningRoutes') {
      return `RemoteLearningRoutes(allowPreparation=${Boolean(el.props?.allowPreparation)})`;
    }
    if (typeName === 'RoleRoute') {
      return `RoleRoute(${(el.props?.allowedRoles || []).join(',')})`;
    }
    if (typeName === 'AuthenticatedRoute') {
      return `AuthenticatedRoute(${el.props?.loginPath || ''})`;
    }
    if (el.props?.personal) {
      return `${typeName}(personal=true)`;
    }
    return typeName;
  }

  function walk(node, guardChain = [], prefix = '') {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((child) => walk(child, guardChain, prefix));
      return;
    }
    if (node.type === 'APP_ROUTES_PLACEHOLDER') {
      entries.push({ path: '<appRoutes>', guards: [...guardChain], element: 'APP_ROUTES' });
      return;
    }
    if (node.type === 'Route') {
      const { path: routePath, index, element, children } = node.props || {};
      const nextPrefix = routePath
        ? (routePath.startsWith('/') || routePath === '*' ? routePath : `${prefix.replace(/\/$/, '')}/${routePath}`)
        : prefix;

      if (children !== undefined) {
        const nextGuard = element ? [...guardChain, describeElement(element)] : guardChain;
        walk(children, nextGuard, nextPrefix);
        return;
      }

      entries.push({
        path: index ? `${prefix || '/'}[index]` : nextPrefix,
        guards: [...guardChain],
        element: describeElement(element),
      });
      return;
    }
    walk(node.props?.children, guardChain, prefix);
  }

  walk(tree);
  return entries;
}

test('AppRouter declares every expected route with its exact guard chain and target', () => {
  const routes = collectAppRoutes();

  const expected = [
    // Public
    { path: '/', guards: [], element: 'LAZY:@/pages/Home/Home' },
    { path: '/onboarding', guards: [], element: 'LAZY:@/pages/Onboarding/Onboarding' },
    { path: '/no-access', guards: [], element: 'LAZY:@/pages/Others/NoAccess' },
    { path: '/privacy', guards: [], element: 'LAZY:@/pages/Privacy/AppPrivacy' },
    { path: '/account-deletion', guards: [], element: 'LAZY:@/pages/Privacy/AccountDeletion' },
    { path: '/privacy/quick-prep', guards: [], element: 'LAZY:@/pages/Privacy/QuickPrepPrivacy' },
    { path: '/platform/login', guards: [], element: 'Navigate(/login)' },

    // Guest
    { path: '/login', guards: ['GuestRoute'], element: 'LAZY:@/pages/Login/Login' },
    { path: '/register', guards: ['GuestRoute'], element: 'LAZY:@/pages/Register/Register' },
    { path: '/forgot-password', guards: ['GuestRoute'], element: 'LAZY:@/pages/ForgotPassword/ForgotPassword' },

    // Owner only
    { path: '/school/delete-request', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER)'], element: 'LAZY:@/pages/SchoolSettings/SchoolDeleteRequest' },

    // Platform admin
    { path: '/platform[index]', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPER_ADMIN)', 'LAZY:@/layouts/PlatformLayout/PlatformLayout'], element: 'Navigate(dashboard)' },
    { path: '/platform/dashboard', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPER_ADMIN)', 'LAZY:@/layouts/PlatformLayout/PlatformLayout'], element: 'LAZY:@/pages/PlatformDashboard/PlatformDashboard' },
    { path: '/platform/schools', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPER_ADMIN)', 'LAZY:@/layouts/PlatformLayout/PlatformLayout'], element: 'LAZY:@/pages/PlatformSchools/PlatformSchools' },
    { path: '/platform/schools/:schoolId', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPER_ADMIN)', 'LAZY:@/layouts/PlatformLayout/PlatformLayout'], element: 'LAZY:@/pages/PlatformSchoolDetails/PlatformSchoolDetails' },

    // Owner / Supervisor / SuperAdmin
    { path: '/school/managers', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,SUPER_ADMIN)'], element: 'LAZY:@/pages/SchoolManagers/List' },
    { path: '/school/staff-members', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,SUPER_ADMIN)'], element: 'LAZY:@/pages/StaffMembers/StaffMembers' },

    // Owner / Supervisor
    { path: '/school/managers/add', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR)'], element: 'LAZY:@/pages/SchoolManagers/Add' },
    { path: '/school/permissions', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR)'], element: 'LAZY:@/pages/SchoolPermissions/SchoolPermissions' },

    // Curriculum (Owner / Supervisor / Manager)
    { path: '/school/curriculum', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Curriculum/CurriculumManagement' },

    // School administration (OWNER, SUPERVISOR, MANAGER)
    { path: '/school/announcements', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(announcements:read)->LAZY:@/pages/Announcements/AnnouncementsManagement' },
    { path: '/school/dashboard', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/SchoolDashboard/SchoolDashboard' },
    { path: '/subject-offerings', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/SubjectOfferings/SubjectOfferings' },
    { path: '/school/teacher-constraints', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/TeacherConstraints/TeacherConstraints' },
    { path: '/school/absence-excuses', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(attendance:read)->LAZY:@/pages/AbsenceExcuses/AbsenceExcuses' },
    { path: '/school/late-reasons', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(teacherAttendance:read)->LAZY:@/pages/LateReasons/LateReasons' },
    { path: '/school/early-leaves', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(attendance:update)->LAZY:@/pages/School/Attendance/EarlyLeaves' },
    { path: '/school/teacher-absence-excuses', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(teacherAttendance:read)->LAZY:@/pages/TeacherAbsenceExcuses/TeacherAbsenceExcuses' },
    { path: '/school/class-round', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/ClassRound/ClassRound' },
    { path: '/school/lesson-observations', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/LessonObservations/LessonObservations' },
    { path: '/school/terms', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Terms/Terms' },
    { path: '/school/settings', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/SchoolSettings/SchoolSettings' },
    { path: '/school/teacher-attendance', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/TeacherAttendance/TeacherAttendanceAdmin' },
    { path: '/school/daily-tracking', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(dailyTracking:read)->LAZY:@/pages/DailyTrackingReport/DailyTrackingReport' },
    { path: '/school/remote-learning', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RemoteLearningRoutes(allowPreparation=false)' },
    { path: '/school/platform-stats', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RemoteLearningRoutes(allowPreparation=true)' },
    { path: '/school/staff-attendance', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(staffAttendance:read)->LAZY:@/pages/School/StaffAttendance/StaffAttendanceAdmin' },
    { path: '/school/staff-late-reasons', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(staffAttendance:read)->LAZY:@/pages/StaffLateReasons/StaffLateReasons' },
    { path: '/school/staff-leave-requests', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(staffAttendance:read)->LAZY:@/pages/StaffLeaveRequests/StaffLeaveRequests' },
    { path: '/school/staff-absence-excuses', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'RequirePermission(staffAttendance:read)->LAZY:@/pages/StaffAbsenceExcuses/StaffAbsenceExcuses' },
    { path: '/school/duty', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Duty/CoverageBoard' },
    { path: '/school/leave-requests', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Duty/LeaveRequests' },
    { path: '/school/cover-report', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(OWNER,SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Duty/CoverReport' },

    // Personal cover (SUPERVISOR, MANAGER)
    { path: '/school/my-cover', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/School/Duty/MyCover' },
    { path: '/school/cover-register', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(SUPERVISOR,MANAGER)'], element: 'LAZY:@/pages/TeacherAttendance/TeacherAttendance' },

    // Personal staff attendance (MANAGER, SUPERVISOR, STAFF)
    { path: '/staff-attendance', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(MANAGER,SUPERVISOR,STAFF)'], element: 'LAZY:@/pages/StaffAttendance/StaffAttendance' },
    { path: '/staff-leave-requests', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(MANAGER,SUPERVISOR,STAFF)'], element: 'LAZY:@/pages/StaffLeaveRequests/StaffLeaveRequests(personal=true)' },
    { path: '/staff-absence-excuses', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(MANAGER,SUPERVISOR,STAFF)'], element: 'LAZY:@/pages/StaffAbsenceExcuses/MyStaffAbsenceExcuses' },

    // Teacher
    { path: '/teacher', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'Navigate(/teacher/dashboard)' },
    { path: '/teacher/dashboard', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherDashboard/TeacherDashboard' },
    { path: '/teacher/schedule', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherSchedule/TeacherSchedule' },
    { path: '/teacher/classes', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherClasses/TeacherClasses' },
    { path: '/teacher/students', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'Navigate(/teacher/classes)' },
    { path: '/teacher/lectures', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'Navigate(/teacher/schedule)' },
    { path: '/teacher/observations', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/MyObservations/MyObservations' },
    { path: '/teacher/attendance', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherAttendance/TeacherAttendance' },
    { path: '/teacher/daily-tracking', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/DailyTrackingReport/DailyTrackingReport' },
    { path: '/teacher/duty', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherDuty/TeacherDuty' },
    { path: '/teacher/check-in', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherCheckIn/TeacherCheckIn' },
    { path: '/teacher/absence-excuses', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherAbsenceExcuses/MyTeacherAbsenceExcuses' },
    { path: '/teacher/exams', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherExams/TeacherExams' },
    { path: '/teacher/exams/add', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherExamAdd/TeacherExamAdd' },
    { path: '/teacher/exams/edit/:id', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherExamAdd/TeacherExamAdd' },
    { path: '/teacher/grading/exams', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherExamGrading/TeacherExamGrading' },
    { path: '/teacher/projects', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherProjects/TeacherProjects' },
    { path: '/teacher/grading/projects', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherProjectGrading/TeacherProjectGrading' },
    { path: '/teacher/homework-submissions', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherHomework/TeacherHomeworkSubmissions' },
    { path: '/teacher/homework-submissions/:resourceId', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherHomework/TeacherHomeworkSubmissions' },
    { path: '/teacher/preparations', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherPreparations/TeacherPreparations' },
    { path: '/teacher/preparations/add', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/School/Preparation/Add' },
    { path: '/teacher/preparation/add', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/School/Preparation/Add' },
    { path: '/teacher/preparations/edit/:id', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/School/Preparation/Edit' },
    { path: '/teacher/preparations/:id', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/School/Preparation/Profile' },
    { path: '/teacher/library', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherLibrary/TeacherLibrary' },
    { path: '/teacher/profile', guards: ['AuthenticatedRoute(/login)', 'RoleRoute(TEACHER)'], element: 'LAZY:@/pages/TeacherProfile/TeacherProfile' },

    // Modular appRoutes
    { path: '<appRoutes>', guards: ['AuthenticatedRoute(/login)'], element: 'APP_ROUTES' },

    // Fallback
    { path: '*', guards: [], element: 'Navigate(/)' },
  ];

  assert.deepEqual(routes, expected);
});
