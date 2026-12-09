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
import { isSchoolAdminRole } from "@/shared/auth/roles";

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

const Sidebar = ({ active, setActive }) => {
  const isMinistry = useGradingSystem() === "ministry";
  /*
   * نظام الصلاحيات الجديد يخزن الصلاحيات كمصفوفة:
   * ["school.students.read", ...]
   *
   * نطلب صلاحيات كل قسم منفصلة حتى يظل تصميم
   * الـSidebar القديم كما هو بدون أي تغيير بصري.
   */
  const announcementsPermissions =
    usePermissions("announcements");

  const studentsPermissions =
    usePermissions("students");

  const teachersPermissions =
    usePermissions("teachers");

  const subjectsPermissions =
    usePermissions("subjects");

  const subjectOfferingsPermissions =
    usePermissions("subjectOfferings");

  const classesPermissions =
    usePermissions("classes");

  const lecturesPermissions =
    usePermissions("lectures");

  const gradesCriteriaPermissions =
    usePermissions("gradesCriteria");

  const examsPermissions =
    usePermissions("exams");

  const projectsPermissions =
    usePermissions("projects");

  const attendancePermissions =
    usePermissions("attendance");

  const dailyTrackingPermissions =
    usePermissions("dailyTracking");

  const preparationPermissions =
    usePermissions("preparation");

  const libraryPermissions =
    usePermissions("library");

  const financialPermissions =
    usePermissions("financial");

  const expensesPermissions =
    usePermissions("expenses");

  const teacherAttendancePermissions =
    usePermissions("teacherAttendance");

  const staffAttendancePermissions =
    usePermissions("staffAttendance");

  const dutyPermissions =
    usePermissions("duty");

  const curriculumPermissions =
    usePermissions("curriculum");

  const schoolSettingsPermissions =
    usePermissions("schoolSettings");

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

  const canManageAcademicYears =
    role === "OWNER" ||
    role === "SUPERVISOR";

  const canManageSchoolSettings =
    role === "OWNER" ||
    role === "MANAGER" ||
    role === "SUPERVISOR";

  const categories = useMemo(() => {
    const baseCategories = [
      {
        title: "الرئيسية",
        items: [
          {
            name: "لوحة التحكم",
            Icon: DashboardRounded,
            iconType: "mui",
            to: "/school/dashboard",
            show: !isTeacher,
          },
          {
            name: "الإعلانات",
            Icon: CampaignRounded,
            iconType: "mui",
            to: "/school/announcements",
            show: !isTeacher && (
              role === "OWNER" ||
              role === "SUPERVISOR" ||
              (role === "MANAGER" && announcementsPermissions.read)
            ),
          },
        ],
      },
      {
        title: "الأفراد",
        items: [
          {
            name: "إدارة الطلاب",
            icon: userIcon,
            to: "/users/students",
            show: studentsPermissions.read,
          },
          {
            name: "إحصائيات الطلاب",
            Icon: InsightsRounded,
            iconType: "mui",
            to: "/users/students/statistics",
            show: studentsPermissions.read,
          },
          {
            name: "وثائق الإقامة",
            Icon: BadgeRounded,
            iconType: "mui",
            to: "/users/students/residency-documents",
            show: studentsPermissions.read,
          },
          {
            name: "إدارة المعلمين",
            icon: teacherIcon,
            to: "/users/teachers",
            show: teachersPermissions.read,
          },
          {
            name: "المديرون والمساعدون",
            Icon: ManageAccountsRounded,
            iconType: "mui",
            to: "/school/managers",
            show:
              role === "OWNER" ||
              role === "SUPERVISOR",
          },
          {
            name: "موظفو الخدمات",
            Icon: BadgeRounded,
            iconType: "mui",
            to: "/school/staff-members",
            show:
              role === "OWNER" ||
              role === "SUPERVISOR",
          },
        ],
      },
      {
        title: "الإدارة الأكاديمية",
        items: [
          {
            name: "السنوات الدراسية",
            Icon: CalendarMonthRounded,
            iconType: "mui",
            to: "/school/academic-years",
            show: canManageAcademicYears,
          },
          {
            name: "ترقية الطلاب",
            Icon: UpgradeRounded,
            iconType: "mui",
            to: "/school/student-promotion",
            show: canManageAcademicYears,
          },
          {
            name: "إدارة الترمات",
            Icon: EventNoteRounded,
            iconType: "mui",
            to: "/school/terms",
            show: canManageAcademicYears,
          },
          {
            name: "إدارة المراحل",
            Icon: AccountTreeRounded,
            iconType: "mui",
            to: "/school/stages",
            show: classesPermissions.read,
          },
          {
            name: "إدارة الصفوف",
            Icon: SchoolRounded,
            iconType: "mui",
            to: "/school/grade-levels",
            show: classesPermissions.read,
          },
          {
            name: "إدارة المواد",
            icon: subjectIcon,
            to: "/school/subjects",
            show: subjectsPermissions.read,
          },
          {
            name: "عروض المواد",
            Icon: AutoStoriesRounded,
            iconType: "mui",
            to: "/subject-offerings",
            show:
              subjectOfferingsPermissions.read ||
              subjectsPermissions.read,
          },
          {
            name: "المناهج والدروس",
            Icon: AutoStoriesRounded,
            iconType: "mui",
            to: "/school/curriculum",
            show:
              role === "OWNER" ||
              (role === "MANAGER" &&
                curriculumPermissions.read),
          },
          {
            name: "إدارة الفصول",
            icon: userIcon,
            to: "/school/classes",
            show: classesPermissions.read,
          },
          {
            name: "إدارة الحصص",
            icon: lectureIcon,
            to: "/school/lectures",
            show: lecturesPermissions.read,
          },
          {
            name: "أوقات المعلمين",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/school/teacher-constraints",
            show:
              lecturesPermissions.read &&
              teachersPermissions.read,
          },
        ],
      },
      {
        title: "إعدادات النظام",
        items: [
          {
            name: "إعدادات المدرسة",
            Icon: SettingsRounded,
            iconType: "mui",
            to: "/school/settings",
            show:
              canManageSchoolSettings &&
              schoolSettingsPermissions.read,
          },
          {
            name: "طلب حذف المدرسة بالكامل",
            Icon: DeleteForeverRounded,
            iconType: "mui",
            to: "/school/delete-request",
            show: role === "OWNER",
          },
        ],
      },
      {
        title: "التقييم والاختبارات",
        items: [
          {
            name: "توزيع الدرجات",
            icon: gradesCriteriaIcon,
            to: "/school/gradesCriteria",
            show: !isMinistry && gradesCriteriaPermissions.read,
          },
          {
            name: "السجل السنوي",
            Icon: FactCheckRounded,
            iconType: "mui",
            to: "/school/grade-register",
            show: isMinistry,
          },
          {
            name: "إدارة الاختبارات",
            icon: examsIcon,
            to: "/school/exams",
            show: examsPermissions.read,
          },
          {
            name: "إدارة المشروعات",
            icon: projectsIcon,
            to: "/school/projects",
            show: projectsPermissions.read,
          },
        ],
      },
      {
        title: "الخدمات والمتابعة",
        items: [
          {
            name: "إدارة حضور الطلاب",
            icon: absenceIcon,
            to: "/school/attendance",
            show: attendancePermissions.read,
          },
          {
            // الطرف الآخر من إشعار الغياب. بدونها تسأل المدرسة ولا تسمع،
            // وتكتب الأسرة ولا تُجاب.
            name: "أعذار الغياب",
            Icon: FactCheckRounded,
            iconType: "mui",
            to: "/school/absence-excuses",
            show: attendancePermissions.read,
          },
          {
            name: "استئذان الطلاب",
            Icon: ScheduleRounded,
            iconType: "mui",
            to: "/school/early-leaves",
            show: attendancePermissions.edit && isSchoolAdminRole(role),
          },
          {
            name: "سجل الفصل",
            Icon: TableChartRounded,
            iconType: "mui",
            to: "/school/class-record",
            show: attendancePermissions.read,
          },
          {
            // أيام الدراسة عن بُعد، وحصص كل فصل وروابطها، وروابط المعلمين.
            name: "التعليم عن بُعد",
            Icon: LaptopChromebookRounded,
            iconType: "mui",
            to: "/school/remote-learning",
            show: canManageSchoolSettings && lecturesPermissions.read,
          },
          {
            name: "إحصائيات المنصة",
            Icon: BarChartRounded,
            iconType: "mui",
            to: "/school/platform-stats",
            show: canManageSchoolSettings && (lecturesPermissions.read || preparationPermissions.read),
          },
          {
            name: "حضور المعلمين",
            Icon: HowToRegRounded,
            iconType: "mui",
            to: "/school/teacher-attendance",
            show:
              canManageSchoolSettings &&
              teacherAttendancePermissions.read,
          },
          {
            // الشرح كان يُخزَّن ولا يُعرض في أي شاشة، فلا قرار يُبنى عليه.
            name: "أعذار التأخير",
            Icon: ScheduleRounded,
            iconType: "mui",
            to: "/school/late-reasons",
            show: teacherAttendancePermissions.read,
          },
          {
            name: "أعذار غياب المعلمين",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/school/teacher-absence-excuses",
            show: teacherAttendancePermissions.read,
          },
          {
            // ما يراه المشرف حين ينظر داخل الفصل. الحصة، لا اليوم: معلمة
            // تبصم في موعدها وتصل الحصة الرابعة متأخرة.
            name: "جولة الفصول",
            Icon: TourRounded,
            iconType: "mui",
            to: "/school/class-round",
            show: dutyPermissions.read,
          },
          {
            name: "سجل ملاحظات الحصص",
            Icon: FactCheckRounded,
            iconType: "mui",
            to: "/school/lesson-observations",
            show: dutyPermissions.read,
          },
          {
            name: "حضور الموظفين",
            Icon: HowToRegRounded,
            iconType: "mui",
            to: "/school/staff-attendance",
            show: staffAttendancePermissions.read,
          },
          {
            name: "أعذار تأخير الموظفين",
            Icon: ScheduleRounded,
            iconType: "mui",
            to: "/school/staff-late-reasons",
            show: staffAttendancePermissions.read,
          },
          {
            name: "استئذانات الموظفين",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/school/staff-leave-requests",
            show: staffAttendancePermissions.read,
          },
          {
            name: "أعذار غياب الموظفين",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/school/staff-absence-excuses",
            show: staffAttendancePermissions.read,
          },
          {
            name: "حضوري",
            Icon: HowToRegRounded,
            iconType: "mui",
            to: "/staff-attendance",
            show: role === "MANAGER" || role === "SUPERVISOR",
          },
          {
            name: "استئذاناتي",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/staff-leave-requests",
            show: role === "MANAGER" || role === "SUPERVISOR",
          },
          {
            name: "أعذار الغياب",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/staff-absence-excuses",
            show: role === "MANAGER" || role === "SUPERVISOR",
          },
          {
            name: "حصص الاحتياط",
            Icon: ShieldRounded,
            iconType: "mui",
            to: "/school/my-cover",
            show: role === "MANAGER" || role === "SUPERVISOR",
          },
          {
            name: "الانتظار والمناوبة",
            Icon: ShieldRounded,
            iconType: "mui",
            to: "/school/duty",
            show:
              canManageSchoolSettings &&
              dutyPermissions.read,
          },
          {
            name: "طلبات الاستئذان",
            Icon: EventBusyRounded,
            iconType: "mui",
            to: "/school/leave-requests",
            show:
              canManageSchoolSettings &&
              dutyPermissions.read,
          },
          {
            name: "تقرير الانتظار",
            Icon: InsightsRounded,
            iconType: "mui",
            to: "/school/cover-report",
            show:
              canManageSchoolSettings &&
              dutyPermissions.read,
          },
          {
            name: "سجل المتابعة اليومي",
            Icon: InsightsRounded,
            iconType: "mui",
            to: "/school/daily-tracking",
            show:
              role === "OWNER" ||
              role === "SUPERVISOR" ||
              dailyTrackingPermissions.read,
          },
          {
            name: "إدارة التحضير",
            icon: preparationIcon,
            to: "/school/preparation",
            show: preparationPermissions.read,
          },
          {
            name: "إدارة المكتبة",
            icon: booksIcon,
            to: "/school/library",
            show: libraryPermissions.read,
          },
        ],
      },
      {
        title: "الماليات والحسابات",
        items: [
          {
            name: "السجلات المالية",
            Icon: FolderCopyOutlined,
            iconType: "mui",
            to: "/financial/all-records",
            show: financialPermissions.read,
          },
          {
            name: "مصاريف الطلاب",
            Icon: AccountBalanceWallet,
            iconType: "mui",
            to: "/financial/records",
            show: financialPermissions.read,
          },
          {
            name: "الباص",
            Icon: DirectionsBus,
            iconType: "mui",
            to: "/financial/bus",
            show: financialPermissions.read,
          },
          {
            name: "الرحلات",
            Icon: Route,
            iconType: "mui",
            to: "/financial/trips",
            show: financialPermissions.read,
          },
          {
            name: "الرسوم الإضافية",
            Icon: AddCardRounded,
            iconType: "mui",
            to: "/financial/additional-fees",
            show: financialPermissions.read,
          },
          {
            name: "إعدادات الرسوم",
            Icon: ReceiptLong,
            iconType: "mui",
            to: "/financial/fee-configs",
            show: financialPermissions.read,
          },
          {
            name: "خطط التقسيط",
            Icon: ViewList,
            iconType: "mui",
            to: "/financial/installment-plans",
            show: financialPermissions.read,
          },
          {
            name: "الخصومات",
            Icon: LocalOffer,
            iconType: "mui",
            to: "/financial/discounts",
            show: financialPermissions.read,
          },
          {
            name: "البنود بالقطعة",
            Icon: CheckroomRounded,
            iconType: "mui",
            to: "/financial/fee-items",
            show: financialPermissions.read,
          },
        ],
      },
      {
        title: "المصروفات",
        items: [
          {
            name: "المصروفات",
            Icon: MoneyOff,
            iconType: "mui",
            to: "/expenses",
            show: expensesPermissions.read,
          },
          {
            name: "تصنيفات المصروفات",
            Icon: CategoryIcon,
            iconType: "mui",
            to: "/expenses/categories",
            show: expensesPermissions.read,
          },
        ],
      },
    ];

    if (role === "STAFF") {
      /*
       * Service staff reach their own attendance and nothing else — every
       * other route answers 403 for them — so the sidebar offers only that.
       */
      return [
        {
          title: "الحضور",
          items: [
            {
              name: "حضوري",
              Icon: HowToRegRounded,
              iconType: "mui",
              to: "/staff-attendance",
              show: true,
            },
            {
              name: "استئذاناتي",
              Icon: EventBusyRounded,
              iconType: "mui",
              to: "/staff-leave-requests",
              show: true,
            },
            {
              name: "أعذار الغياب",
              Icon: EventBusyRounded,
              iconType: "mui",
              to: "/staff-absence-excuses",
              show: true,
            },
          ],
        },
      ];
    }

    if (isTeacher) {
      /*
       * روابط المعلم تطابق مسارات بوابته. الصلاحيات المخزنة لا تتجاوز
       * حارس أدوار الإدارة، لذلك لا نعرض روابط إدارية تؤدي إلى 403.
       */
      return [
        {
          title: "الرئيسية",
          items: [
            {
              name: "لوحة التحكم",
              Icon: DashboardRounded,
              iconType: "mui",
              to: "/teacher/dashboard",
              show: true,
            },
            {
              name: "جدولي الدراسي",
              icon: scheduleIcon,
              to: "/teacher/schedule",
              show: true,
            },
            {
              name: "فصولي وطلابي",
              Icon: GroupsRounded,
              iconType: "mui",
              to: "/teacher/classes",
              show: true,
            },
          ],
        },
        {
          title: "التقييم والاختبارات",
          items: [
            {
              name: "السجل السنوي",
              Icon: FactCheckRounded,
              iconType: "mui",
              to: "/teacher/grade-register",
              show: isMinistry,
            },
            {
              name: "اختباراتي",
              icon: examsIcon,
              to: "/teacher/exams",
              show: true,
            },
            {
              name: "تصحيح الاختبارات",
              Icon: FactCheckRounded,
              iconType: "mui",
              to: "/teacher/grading/exams",
              show: true,
            },
            {
              name: "تسليمات الواجبات",
              Icon: TaskAltRounded,
              iconType: "mui",
              to: "/teacher/homework-submissions",
              show: true,
            },
            {
              name: "مشروعاتي",
              icon: projectsIcon,
              to: "/teacher/projects",
              show: true,
            },
            {
              name: "تصحيح المشروعات",
              Icon: AssignmentTurnedInRounded,
              iconType: "mui",
              to: "/teacher/grading/projects",
              show: true,
            },
          ],
        },
        {
          title: "الخدمات والمتابعة",
          items: [
            {
              name: "حضور الطلاب",
              Icon: HowToRegRounded,
              iconType: "mui",
              to: "/teacher/attendance",
              show: true,
            },
            {
              name: "سجل الفصل",
              Icon: TableChartRounded,
              iconType: "mui",
              to: "/teacher/class-record",
              show: true,
            },
            {
              name: "تسجيل حضوري",
              Icon: HowToRegRounded,
              iconType: "mui",
              to: "/teacher/check-in",
              show: true,
            },
            {
              // ما كُتب عن حصصه في جولة الفصول. من غير هذا يصله إشعار يقول
              // إن شيئًا سُجّل عليه ولا يملك موضعًا يقول فيه ما حدث.
              name: "ملاحظات على حصصي",
              Icon: RateReviewRounded,
              iconType: "mui",
              to: "/teacher/observations",
              show: true,
            },
            {
              name: "الاستئذان والاحتياطي",
              Icon: EventBusyRounded,
              iconType: "mui",
              to: "/teacher/duty",
              show: true,
            },
            {
              name: "تحضيراتي",
              icon: preparationIcon,
              to: "/teacher/preparations",
              show: true,
            },
            {
              name: "المكتبة",
              icon: booksIcon,
              to: "/teacher/library",
              show: true,
            },
          ],
        },
        {
          title: "الحساب",
          items: [
            {
              name: "حسابي",
              Icon: AccountCircleRounded,
              iconType: "mui",
              to: "/teacher/profile",
              show: true,
            },
          ],
        },
      ];
    }

    return baseCategories;
  }, [
    role,
    isTeacher,
    canManageAcademicYears,
    canManageSchoolSettings,
    announcementsPermissions.read,
    studentsPermissions.read,
    teachersPermissions.read,
    subjectsPermissions.read,
    subjectOfferingsPermissions.read,
    classesPermissions.read,
    lecturesPermissions.read,
    gradesCriteriaPermissions.read,
    isMinistry,
    examsPermissions.read,
    projectsPermissions.read,
    attendancePermissions.read,
    attendancePermissions.edit,
    dailyTrackingPermissions.read,
    preparationPermissions.read,
    libraryPermissions.read,
    financialPermissions.read,
    expensesPermissions.read,
    teacherAttendancePermissions.read,
    staffAttendancePermissions.read,
    dutyPermissions.read,
    curriculumPermissions.read,
    schoolSettingsPermissions.read,
  ]);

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
