import { useEffect } from "react";

import {
  BrowserRouter,
  useNavigate,
} from "react-router-dom";

import {
  AuthProvider,
  useSignOut,
} from "react-auth-kit";

import {
  registerSessionNavigator,
} from "@/shared/api/client";

import {
  ThemeProvider,
} from "@mui/material/styles";

import {
  ToastContainer,
} from "react-toastify";

import AppRouter from "@/app/AppRouter";

import AttendanceAlerts from "@/components/Notifications/AttendanceAlerts";

import {
  theme,
} from "@/utils/theme/theme";

import "react-toastify/dist/ReactToastify.css";
import "@/styles/toast.css";

function SessionNavigationBridge() {
  const navigate = useNavigate();
  const signOut = useSignOut();

  useEffect(() => {
    registerSessionNavigator((path, state) => {
      signOut();
      navigate(path, {
        replace: true,
        state,
      });
    });

    return () => {
      registerSessionNavigator(null);
    };
  }, [navigate, signOut]);

  return null;
}

function App() {
  return (
    <AuthProvider
      authType="cookie"
      authName="_auth"
      cookieDomain={
        window.location.hostname
      }
      cookieSecure={
        window.location.protocol ===
        "https:"
      }
    >
      <ThemeProvider theme={theme}>
        <BrowserRouter
          future={{
            v7_startTransition:
              true,

            v7_relativeSplatPath:
              true,
          }}
        >
          <SessionNavigationBridge />
          <AppRouter />

          {/*
            Above the router on purpose: one poller for the whole app that
            survives navigation, instead of one per screen — and a lateness
            or an absence reaches the user wherever they happen to be.
          */}
          <AttendanceAlerts />

          <ToastContainer
            position="top-left"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            rtl
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
            limit={3}
            className="nasaq-toast-container"
            toastClassName="nasaq-toast"
            bodyClassName="nasaq-toast-body"
            progressClassName="nasaq-toast-progress"
          />
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
