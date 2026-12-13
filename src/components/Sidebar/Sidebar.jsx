import useGradingSystem from "@/utils/hooks/useGradingSystem";
import "./Sidebar.scss";

import {
  Collapse,
  Stack,
  Typography,
} from "@mui/material";

import {
  BadgeRounded,
  AccountBalanceWallet,
  CampaignRounded,
  AddCardRounded,
  AccountTreeRounded,
  AutoStoriesRounded,
  CalendarMonthRounded,
  EventNoteRounded,
  Category as CategoryIcon,
  DashboardRounded,
  GroupsRounded,
  HowToRegRounded,
  ShieldRounded,
  EventBusyRounded,
  InsightsRounded,
  FactCheckRounded,
  TourRounded,
  RateReviewRounded,
  ScheduleRounded,
  AssignmentTurnedInRounded,
  TaskAltRounded,
  LaptopChromebookRounded,
  BarChartRounded,
  AccountCircleRounded,
  DirectionsBus,
  ExpandLess,
  ExpandMore,
  FolderCopyOutlined,
  LocalOffer,
  CheckroomRounded,
  Logout,
  ManageAccountsRounded,
  MoneyOff,
  ReceiptLong,
  Route,
  SchoolRounded,
  SettingsRounded,
  DeleteForeverRounded,
  UpgradeRounded,
  ViewList,
  TableChartRounded,
} from "@mui/icons-material";

import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useAuthUser,
  useSignOut,
} from "react-auth-kit";

import { toast } from "react-toastify";
import Cookies from "js-cookie";

import nasaqLogo from "@/images/wadq-logo.png";

import userIcon from "@/icons/user.json";
import teacherIcon from "@/icons/teacher.json";
import subjectIcon from "@/icons/subject.json";
import booksIcon from "@/icons/books.json";
import lectureIcon from "@/icons/Lecture.json";
import absenceIcon from "@/icons/absence.json";
import gradesCriteriaIcon from "@/icons/gradesCriteria.json";
import examsIcon from "@/icons/exams.json";
import projectsIcon from "@/icons/projects.json";
import scheduleIcon from "@/icons/schedule.json";
import preparationIcon from "@/icons/preparation.json";

import HoverLottie from "../HoverLottie";
import NotificationBell from "../Notifications/NotificationBell";
import usePermissions from "@/utils/hooks/usePermissions";
import { buildSidebarCategories } from "./sidebarConfig";

const MUI_ICONS = {
  BadgeRounded,
  AccountBalanceWallet,
  CampaignRounded,
  AddCardRounded,
  AccountTreeRounded,
  AutoStoriesRounded,
  CalendarMonthRounded,
  EventNoteRounded,
  CategoryIcon,
  DashboardRounded,
  GroupsRounded,
  HowToRegRounded,
  ShieldRounded,
  EventBusyRounded,
  InsightsRounded,
  FactCheckRounded,
  TourRounded,
  RateReviewRounded,
  ScheduleRounded,
  AssignmentTurnedInRounded,
  TaskAltRounded,
  LaptopChromebookRounded,
  BarChartRounded,
  AccountCircleRounded,
  DirectionsBus,
  FolderCopyOutlined,
  LocalOffer,
  CheckroomRounded,
  ManageAccountsRounded,
  MoneyOff,
  ReceiptLong,
  Route,
  SchoolRounded,
  SettingsRounded,
  DeleteForeverRounded,
  UpgradeRounded,
  ViewList,
  TableChartRounded,
};

const LOTTIE_ICONS = {
  user: userIcon,
  teacher: teacherIcon,
  subject: subjectIcon,
  books: booksIcon,
  lecture: lectureIcon,
  absence: absenceIcon,
  gradesCriteria: gradesCriteriaIcon,
  exams: examsIcon,
  projects: projectsIcon,
  schedule: scheduleIcon,
  preparation: preparationIcon,
};

const normalizeRole = (role) =>
  String(role || "")
    .trim()
    .toUpperCase();

const getAuthenticatedUser = (authState) => {
  const candidates = [
    authState?.user,
    authState?.admin,
    authState?.data?.user,
    authState?.data?.admin,
    authState?.data?.data?.user,
    authState?.data?.data?.admin,
    authState,
  ];

  return (
    candidates.find(
      (candidate) =>
        candidate &&
        typeof candidate === "object" &&
        (candidate.role ||
          candidate.email ||
          candidate.username ||
          candidate.name ||
          candidate.fullName)
    ) || {}
  );
};

const getDisplayName = (user) => {
  const emailName = user?.email
    ? String(user.email).split("@")[0]
    : "";

  // The full name first: «محمد السيد» rather than «guard01».
  return String(
    user?.fullName ||
      user?.name ||
      user?.username ||
      user?.ownerName ||
      user?.firstName ||
      emailName ||
      "المستخدم"
  ).trim();
};

const ROLE_LABELS = {
  OWNER: "مالك المدرسة",
  SUPERVISOR: "مدير المدرسة",
  MANAGER: "مساعد إداري",
  TEACHER: "معلم",
  STUDENT: "طالب",
  SUPER_ADMIN: "مدير المنصة",
  STAFF: "موظف خدمات",
};

const useSidebarPermissions = () => {
  const announcements = usePermissions("announcements");
  const students = usePermissions("students");
  const teachers = usePermissions("teachers");
  const subjects = usePermissions("subjects");
  const subjectOfferings = usePermissions("subjectOfferings");
  const classes = usePermissions("classes");
  const lectures = usePermissions("lectures");
  const gradesCriteria = usePermissions("gradesCriteria");
  const exams = usePermissions("exams");
  const projects = usePermissions("projects");
  const attendance = usePermissions("attendance");
  const dailyTracking = usePermissions("dailyTracking");
  const preparation = usePermissions("preparation");
  const library = usePermissions("library");
  const financial = usePermissions("financial");
  const expenses = usePermissions("expenses");
  const teacherAttendance = usePermissions("teacherAttendance");
  const staffAttendance = usePermissions("staffAttendance");
  const duty = usePermissions("duty");
  const curriculum = usePermissions("curriculum");
  const schoolSettings = usePermissions("schoolSettings");

  return useMemo(
    () => ({
      announcements: { read: announcements.read },
      students: { read: students.read },
      teachers: { read: teachers.read },
      subjects: { read: subjects.read },
      subjectOfferings: { read: subjectOfferings.read },
      classes: { read: classes.read },
      lectures: { read: lectures.read },
      gradesCriteria: { read: gradesCriteria.read },
      exams: { read: exams.read },
      projects: { read: projects.read },
      attendance: { read: attendance.read, edit: attendance.edit },
      dailyTracking: { read: dailyTracking.read },
      preparation: { read: preparation.read },
      library: { read: library.read },
      financial: { read: financial.read },
      expenses: { read: expenses.read },
      teacherAttendance: { read: teacherAttendance.read },
      staffAttendance: { read: staffAttendance.read },
      duty: { read: duty.read },
      curriculum: { read: curriculum.read },
      schoolSettings: { read: schoolSettings.read },
    }),
    [
      announcements.read,
      students.read,
      teachers.read,
      subjects.read,
      subjectOfferings.read,
      classes.read,
      lectures.read,
      gradesCriteria.read,
      exams.read,
      projects.read,
      attendance.read,
      attendance.edit,
      dailyTracking.read,
      preparation.read,
      library.read,
      financial.read,
      expenses.read,
      teacherAttendance.read,
      staffAttendance.read,
      duty.read,
      curriculum.read,
      schoolSettings.read,
    ]
  );
};

const Sidebar = ({ active, setActive }) => {
  const isMinistry = useGradingSystem() === "ministry";
  const permissions = useSidebarPermissions();

  const getAuthUser = useAuthUser();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const location = useLocation();
  const sidebarRef = useRef(null);

  const authState = getAuthUser?.() || {};
  const user = getAuthenticatedUser(authState);

  const role = normalizeRole(
    user?.role || authState?.role
  );

  const displayName = getDisplayName(user);

  // An assistant with a job title reads «المالية», not «مساعد إداري»;
  // a guard reads «حارس», not «موظف خدمات».
  const roleLabel =
    user?.jobTitle?.name ||
    user?.jobLabel ||
    ROLE_LABELS[role] ||
    "مستخدم";

  const isTeacher = role === "TEACHER";

  const categories = useMemo(
    () =>
      buildSidebarCategories({
        role,
        isMinistry,
        permissions,
        muiIcons: MUI_ICONS,
        lottieIcons: LOTTIE_ICONS,
      }),
    [role, isMinistry, permissions]
  );

  const handleSignOut = () => {
    toast.info(
      `تم تسجيل خروجك بنجاح، وداعًا ${displayName}`
    );

    signOut();

    [
      "_auth",
      "_auth_state",
      "_auth_storage",
      "_auth_type",
    ].forEach((cookieName) => {
      Cookies.remove(cookieName, { path: "/" });
      Cookies.remove(cookieName, {
        path: "/",
        domain: window.location.hostname,
      });
    });

    localStorage.removeItem("permissions");
    localStorage.removeItem("role");
    localStorage.removeItem("user");

    navigate("/", { replace: true });
  };

  return (
    <div
      ref={sidebarRef}
      className={`sideContainer${
        active ? " sidebar-open" : ""
      }`}
      style={{ maxWidth: active ? 280 : 0 }}
      dir="rtl"
    >
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand__identity">
            <img
              src={nasaqLogo}
              alt="شعار منصة نَسّق"
            />

            <div className="sidebar-brand__copy">
              <strong>{isTeacher ? "بوابة المعلم" : role === "STAFF" ? "بوابة الموظف" : "لوحة الإدارة"}</strong>
              <small>
                {isTeacher
                  ? "لوحتك التعليمية بصلاحيات المعلم"
                  : "نَسّق لإدارة المنصة"}
              </small>
            </div>
          </div>

          {!isTeacher && (
            <NotificationBell
              anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              sx={{
                flexShrink: 0,
                width: 40,
                height: 40,
                color: "var(--color-navy)",
                backgroundColor: "rgba(255,255,255,0.78)",
                border: "1px solid rgba(36,74,112,0.10)",
                borderRadius: "12px",
                boxShadow: "0 7px 18px rgba(18,47,77,0.07)",
                "&:hover": {
                  color: "var(--color-gold-dark)",
                  backgroundColor: "var(--color-gold-soft)",
                  borderColor: "rgba(211,164,79,0.28)",
                },
              }}
            />
          )}
        </div>

        <div className="sidebar-content">
          <Stack spacing={1.2}>
            {categories.map((category) => (
              <Category
                key={category.title}
                category={category}
                pathname={location.pathname}
                setActive={setActive}
              />
            ))}
          </Stack>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="sidebar-user__avatar">
              {displayName.charAt(0) || "م"}
            </span>

            <span className="sidebar-user__copy">
              <strong>{displayName}</strong>
              <small>{roleLabel}</small>
            </span>
          </div>

          <button
            type="button"
            className="logout-container"
            onClick={handleSignOut}
          >
            <Logout className="logout-icon" />
            <span className="logout-button">
              تسجيل الخروج
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
};

const Category = ({ category, pathname, setActive }) => {
  const visibleItems = category.items.filter(
    (item) => item.show
  );

  const isActiveCategory = visibleItems.some(
    (item) =>
      item.to &&
      (pathname === item.to ||
        pathname.startsWith(`${item.to}/`))
  );

  const [open, setOpen] = useState(
    isActiveCategory
  );

  useEffect(() => {
    if (isActiveCategory) {
      setOpen(true);
    }
  }, [isActiveCategory]);

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <section className="category">
      <button
        type="button"
        className="category-header"
        onClick={() =>
          setOpen((previous) => !previous)
        }
        aria-expanded={open}
      >
        <Typography
          component="span"
          sx={{
            fontWeight: 800,
            fontSize: "13px",
          }}
        >
          {category.title}
        </Typography>

        {open ? (
          <ExpandLess fontSize="small" />
        ) : (
          <ExpandMore fontSize="small" />
        )}
      </button>

      <Collapse in={open}>
        <Stack spacing={0.7} mt={0.8}>
          {visibleItems.map((item) => (
            <Item
              key={item.to}
              element={item}
              setActive={setActive}
              pathname={pathname}
              shadowedBy={visibleItems
                .map((other) => other.to)
                .filter((to) => to !== item.to && to.startsWith(`${item.to}/`))}
            />
          ))}
        </Stack>
      </Collapse>
    </section>
  );
};

// An item stays lit on its sub-pages (a student's profile under «إدارة الطلاب»),
// but not on a sub-page that has its own item («إحصائيات الطلاب»).
const Item = ({ element, setActive, pathname = "", shadowedBy = [] }) => {
  const [hovered, setHovered] =
    useState(false);
  const IconComponent = element.Icon;

  return (
    <NavLink
      to={element.to}
      className={({ isActive }) => {
        const shadowed = shadowedBy.some(
          (to) => pathname === to || pathname.startsWith(`${to}/`)
        );
        return `item${isActive && !shadowed ? " active" : ""}`;
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        if (window.innerWidth < 769) {
          setActive?.(false);
        }
      }}
    >
      <span className="item-icon">
        {element.iconType === "mui" &&
        IconComponent ? (
          <IconComponent sx={{ fontSize: 19 }} />
        ) : (
          <HoverLottie
            icon={element.icon}
            w={25}
            h={25}
            play={hovered}
          />
        )}
      </span>

      <span className="item-label">
        {element.name}
      </span>
    </NavLink>
  );
};

export default Sidebar;
