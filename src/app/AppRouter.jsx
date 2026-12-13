import { Suspense, lazy } from "react";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Loading from "@/components/Loading";

// =========================
// Public & Guest Pages
// =========================
const Home = lazy(() => import("@/pages/Home/Home"));
const Login = lazy(() => import("@/pages/Login/Login"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword/ForgotPassword"));
const Register = lazy(() => import("@/pages/Register/Register"));
const Onboarding = lazy(() => import("@/pages/Onboarding/Onboarding"));
const NoAccess = lazy(() => import("@/pages/Others/NoAccess"));
const QuickPrepPrivacy = lazy(() => import("@/pages/Privacy/QuickPrepPrivacy"));
const AppPrivacy = lazy(() => import("@/pages/Privacy/AppPrivacy"));
const AccountDeletion = lazy(() => import("@/pages/Privacy/AccountDeletion"));

// =========================
// Remote Learning & Stats
// =========================
const RemoteLearningAdmin = lazy(() => import("@/pages/School/RemoteLearning/RemoteLearningAdmin"));
const PlatformStats = lazy(() => import("@/pages/School/PlatformStats/PlatformStats"));

// =========================
// Guards
// =========================
import AuthenticatedRoute from "@/shared/guards/AuthenticatedRoute";
import GuestRoute from "@/shared/guards/GuestRoute";

// =========================
// Modular Area Routes
// =========================
import { appRoutes } from "@/routes";
import { platformRoutes } from "@/routes/platform.routes";
import {
  ownerOnlyRoutes,
  createSchoolAdminRoutes,
} from "@/routes/schoolAdmin.routes";
import { teacherRoutes } from "@/routes/teacher.routes";

const PUBLIC_ROUTES = [
  { path: "/", Component: Home },
  { path: "/onboarding", Component: Onboarding },
  { path: "/no-access", Component: NoAccess },
  { path: "/privacy", Component: AppPrivacy },
  { path: "/account-deletion", Component: AccountDeletion },
];

const GUEST_ROUTES = [
  { path: "/login", Component: Login },
  { path: "/register", Component: Register },
  // استعادة كلمة المرور — للضيوف فقط، فالمستخدم المسجّل يغيّر كلمته من ملفه الشخصي
  { path: "/forgot-password", Component: ForgotPassword },
];

function RemoteLearningRoutes({ allowPreparation = false }) {
  const lectures = usePermissions("lectures", "read");
  const preparation = usePermissions("preparation", "read");
  const location = useLocation();

  if (!lectures && !(allowPreparation && preparation)) {
    return <Navigate to="/no-access" replace state={{ from: location.pathname }} />;
  }
  return allowPreparation
    ? <PlatformStats canReadRemote={lectures} canReadPreparation={preparation} />
    : <RemoteLearningAdmin />;
}

const AppRouter = () => {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {/* PUBLIC ROUTES */}
        {PUBLIC_ROUTES.map(({ path, Component }) => (
          <Route key={path} path={path} element={<Component />} />
        ))}
        <Route path="/privacy/quick-prep" element={<QuickPrepPrivacy />} />
        <Route path="/platform/login" element={<Navigate to="/login" replace />} />

        {/* GUEST ROUTES */}
        <Route element={<GuestRoute />}>
          {GUEST_ROUTES.map(({ path, Component }) => (
            <Route key={path} path={path} element={<Component />} />
          ))}
        </Route>

        {/* AUTHENTICATED ROUTES */}
        <Route element={<AuthenticatedRoute loginPath="/login" />}>
          {ownerOnlyRoutes}
          {platformRoutes}
          {createSchoolAdminRoutes({ RemoteLearningRoutes })}
          {teacherRoutes}
          {appRoutes}
        </Route>

        {/* UNKNOWN ROUTES */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;
