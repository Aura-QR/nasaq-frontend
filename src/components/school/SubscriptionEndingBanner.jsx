import {
  CloseRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import {
  Alert,
  IconButton,
} from "@mui/material";

import {
  useEffect,
  useState,
} from "react";

import {
  useAuthUser,
} from "react-auth-kit";

import { getMySchoolSubscription } from "@/APIs/school/subscription";
import { ROLES, normalizeRole } from "@/shared/auth/roles";
import {
  getStoredRole,
  getStoredSchoolId,
} from "@/shared/auth/session";
import { unwrapPayload } from "@/utils/platform/platformData";
import {
  formatGregorianDate,
  shouldShowSchoolExpiryBanner,
  toRiyadhYmd,
} from "@/utils/platform/subscriptionStatus";

const SUBSCRIPTION_CACHE_KEY = "nasaq_school_subscription_cache";
const DISMISS_STORAGE_PREFIX = "nasaq_sub_banner_dismissed_";

let inFlightSubscriptionFetch = null;

const readCachedSubscription = (schoolId) => {
  try {
    const raw = sessionStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.schoolId === (schoolId || "")) {
      return parsed.data || null;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

const writeCachedSubscription = (schoolId, data) => {
  try {
    sessionStorage.setItem(
      SUBSCRIPTION_CACHE_KEY,
      JSON.stringify({
        schoolId: schoolId || "",
        data,
      })
    );
  } catch {
    // ignore storage errors
  }
};

const getDismissKey = (schoolId) =>
  `${DISMISS_STORAGE_PREFIX}${schoolId || "me"}`;

const isDismissedToday = (schoolId) => {
  try {
    const todayYmd = toRiyadhYmd(new Date());
    return localStorage.getItem(getDismissKey(schoolId)) === todayYmd;
  } catch {
    return false;
  }
};

const markDismissedToday = (schoolId) => {
  try {
    const todayYmd = toRiyadhYmd(new Date());
    localStorage.setItem(getDismissKey(schoolId), todayYmd);
  } catch {
    // ignore storage errors
  }
};

const SubscriptionEndingBanner = () => {
  const getAuthUser = useAuthUser();
  const authState = getAuthUser?.();

  const role = normalizeRole(
    authState?.user?.role ||
      authState?.role ||
      getStoredRole()
  );

  const schoolId =
    authState?.schoolId ||
    authState?.user?.schoolId ||
    getStoredSchoolId() ||
    "";

  const isEligibleRole =
    role === ROLES.OWNER || role === ROLES.SUPERVISOR;

  const [subscription, setSubscription] = useState(() =>
    isEligibleRole ? readCachedSubscription(schoolId) : null
  );

  const [dismissed, setDismissed] = useState(() =>
    isEligibleRole ? isDismissedToday(schoolId) : true
  );

  useEffect(() => {
    if (!isEligibleRole) {
      setSubscription(null);
      return;
    }

    setDismissed(isDismissedToday(schoolId));

    const cached = readCachedSubscription(schoolId);
    if (cached) {
      setSubscription(cached);
      return;
    }

    let cancelled = false;

    const load = async () => {
      if (!inFlightSubscriptionFetch) {
        inFlightSubscriptionFetch = getMySchoolSubscription().finally(() => {
          inFlightSubscriptionFetch = null;
        });
      }

      const response = await inFlightSubscriptionFetch;
      if (cancelled || response?.status === false) {
        return;
      }

      const data = unwrapPayload(response?.data) || null;
      if (data) {
        writeCachedSubscription(schoolId, data);
        setSubscription(data);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [isEligibleRole, schoolId]);

  if (
    !isEligibleRole ||
    dismissed ||
    !subscription ||
    !shouldShowSchoolExpiryBanner(subscription.daysLeft)
  ) {
    return null;
  }

  const formattedDate = formatGregorianDate(subscription.endsAt);

  const handleDismiss = () => {
    markDismissedToday(schoolId);
    setDismissed(true);
  };

  return (
    <Alert
      severity="warning"
      icon={<WarningAmberRounded />}
      action={
        <IconButton
          size="small"
          color="inherit"
          aria-label="إغلاق التنبيه"
          onClick={handleDismiss}
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      }
      sx={{
        mb: 1.75,
        borderRadius: "14px",
        border: "1px solid rgba(217, 119, 6, 0.35)",
        backgroundColor: "#FFF8E7",
        color: "#7C4D12",
        fontSize: "13px",
        fontWeight: 700,
        alignItems: "center",
        "& .MuiAlert-icon": {
          color: "#D97706",
          ml: 1,
          mr: 0,
        },
        "& .MuiAlert-action": {
          pl: 0,
          pr: 1,
          mr: "auto",
          ml: 0,
        },
      }}
    >
      {`سينتهي اشتراك المدرسة في ${formattedDate}، يرجى التواصل مع فريق نسق لتجديده حتى لا يتوقف الدخول.`}
    </Alert>
  );
};

export default SubscriptionEndingBanner;
