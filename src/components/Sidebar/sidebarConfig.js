import { ROLES, SCHOOL_ADMIN_ROLES } from "@/shared/auth/roles";

const ACADEMIC_ADMIN_ROLES = [ROLES.OWNER, ROLES.SUPERVISOR];
const PERSONAL_STAFF_ROLES = [ROLES.MANAGER, ROLES.SUPERVISOR];

export const STAFF_MENU_CATEGORIES = [
  {
    title: "الحضور",
    items: [
      {
        name: "حضوري",
        to: "/staff-attendance",
        iconType: "mui",
        iconKey: "HowToRegRounded",
      },
      {
        name: "استئذاناتي",
        to: "/staff-leave-requests",
        iconType: "mui",
        iconKey: "EventBusyRounded",
      },
      {
        name: "أعذار الغياب",
        to: "/staff-absence-excuses",
        iconType: "mui",
        iconKey: "EventBusyRounded",
      },
    ],
  },
];

export const TEACHER_MENU_CATEGORIES = [
  {
    title: "الرئيسية",
    items: [
      {
        name: "لوحة التحكم",
        to: "/teacher/dashboard",
        iconType: "mui",
        iconKey: "DashboardRounded",
      },
      {
        name: "جدولي الدراسي",
        to: "/teacher/schedule",
        iconType: "lottie",
        iconKey: "schedule",
      },
      {
        name: "فصولي وطلابي",
        to: "/teacher/classes",
        iconType: "mui",
        iconKey: "GroupsRounded",
      },
    ],
  },
  {
    title: "التقييم والاختبارات",
    items: [
      {
        name: "السجل السنوي",
        to: "/teacher/grade-register",
        iconType: "mui",
        iconKey: "FactCheckRounded",
        gradingSystem: "ministry",
      },
      {
        name: "اختباراتي",
        to: "/teacher/exams",
        iconType: "lottie",
        iconKey: "exams",
      },
      {
        name: "تصحيح الاختبارات",
        to: "/teacher/grading/exams",
        iconType: "mui",
        iconKey: "FactCheckRounded",
      },
      {
        name: "تسليمات الواجبات",
        to: "/teacher/homework-submissions",
        iconType: "mui",
        iconKey: "TaskAltRounded",
      },
      {
        name: "مشروعاتي",
        to: "/teacher/projects",
        iconType: "lottie",
        iconKey: "projects",
      },
      {
        name: "تصحيح المشروعات",
        to: "/teacher/grading/projects",
        iconType: "mui",
        iconKey: "AssignmentTurnedInRounded",
      },
    ],
  },
  {
    title: "الخدمات والمتابعة",
    items: [
      {
        name: "حضور الطلاب",
        to: "/teacher/attendance",
        iconType: "mui",
        iconKey: "HowToRegRounded",
      },
      {
        name: "سجل الفصل",
        to: "/teacher/class-record",
        iconType: "mui",
        iconKey: "TableChartRounded",
      },
      {
        name: "تسجيل حضوري",
        to: "/teacher/check-in",
        iconType: "mui",
        iconKey: "HowToRegRounded",
      },
      {
        // ما كُتب عن حصصه في جولة الفصول. من غير هذا يصله إشعار يقول
        // إن شيئًا سُجّل عليه ولا يملك موضعًا يقول فيه ما حدث.
        name: "ملاحظات على حصصي",
        to: "/teacher/observations",
        iconType: "mui",
        iconKey: "RateReviewRounded",
      },
      {
        name: "الاستئذان والاحتياطي",
        to: "/teacher/duty",
        iconType: "mui",
        iconKey: "EventBusyRounded",
      },
      {
        name: "تحضيراتي",
        to: "/teacher/preparations",
        iconType: "lottie",
        iconKey: "preparation",
      },
      {
        name: "المكتبة",
        to: "/teacher/library",
        iconType: "lottie",
        iconKey: "books",
      },
    ],
  },
  {
    title: "الحساب",
    items: [
      {
        name: "حسابي",
        to: "/teacher/profile",
        iconType: "mui",
        iconKey: "AccountCircleRounded",
      },
    ],
  },
];

export const ADMIN_MENU_CATEGORIES = [
  {
    title: "الرئيسية",
    items: [
      {
        name: "لوحة التحكم",
        to: "/school/dashboard",
        iconType: "mui",
        iconKey: "DashboardRounded",
        excludeRoles: [ROLES.TEACHER],
      },
      {
        name: "الإعلانات",
        to: "/school/announcements",
        iconType: "mui",
        iconKey: "CampaignRounded",
        roles: SCHOOL_ADMIN_ROLES,
        allowRoles: ACADEMIC_ADMIN_ROLES,
        permission: "announcements.read",
      },
    ],
  },
  {
    title: "الأفراد",
    items: [
      {
        name: "إدارة الطلاب",
        to: "/users/students",
        iconType: "lottie",
        iconKey: "user",
        permission: "students.read",
      },
      {
        name: "إحصائيات الطلاب",
        to: "/users/students/statistics",
        iconType: "mui",
        iconKey: "InsightsRounded",
        permission: "students.read",
      },
      {
        name: "وثائق الإقامة",
        to: "/users/students/residency-documents",
        iconType: "mui",
        iconKey: "BadgeRounded",
        permission: "students.read",
      },
      {
        name: "إدارة المعلمين",
        to: "/users/teachers",
        iconType: "lottie",
        iconKey: "teacher",
        permission: "teachers.read",
      },
      {
        name: "المديرون والمساعدون",
        to: "/school/managers",
        iconType: "mui",
        iconKey: "ManageAccountsRounded",
        roles: ACADEMIC_ADMIN_ROLES,
      },
      {
        name: "موظفو الخدمات",
        to: "/school/staff-members",
        iconType: "mui",
        iconKey: "BadgeRounded",
        roles: ACADEMIC_ADMIN_ROLES,
      },
    ],
  },
  {
    title: "الإدارة الأكاديمية",
    items: [
      {
        name: "السنوات الدراسية",
        to: "/school/academic-years",
        iconType: "mui",
        iconKey: "CalendarMonthRounded",
        roles: ACADEMIC_ADMIN_ROLES,
      },
      {
        name: "ترقية الطلاب",
        to: "/school/student-promotion",
        iconType: "mui",
        iconKey: "UpgradeRounded",
        roles: ACADEMIC_ADMIN_ROLES,
      },
      {
        name: "إدارة الترمات",
        to: "/school/terms",
        iconType: "mui",
        iconKey: "EventNoteRounded",
        roles: ACADEMIC_ADMIN_ROLES,
      },
      {
        name: "إدارة المراحل",
        to: "/school/stages",
        iconType: "mui",
        iconKey: "AccountTreeRounded",
        permission: "classes.read",
      },
      {
        name: "إدارة الصفوف",
        to: "/school/grade-levels",
        iconType: "mui",
        iconKey: "SchoolRounded",
        permission: "classes.read",
      },
      {
        name: "إدارة المواد",
        to: "/school/subjects",
        iconType: "lottie",
        iconKey: "subject",
        permission: "subjects.read",
      },
      {
        name: "عروض المواد",
        to: "/subject-offerings",
        iconType: "mui",
        iconKey: "AutoStoriesRounded",
        anyPermissions: ["subjectOfferings.read", "subjects.read"],
      },
      {
        name: "المناهج والدروس",
        to: "/school/curriculum",
        iconType: "mui",
        iconKey: "AutoStoriesRounded",
        roles: [ROLES.OWNER, ROLES.SUPERVISOR, ROLES.MANAGER],
        allowRoles: ACADEMIC_ADMIN_ROLES,
        permission: "curriculum.read",
      },
      {
        name: "إدارة الفصول",
        to: "/school/classes",
        iconType: "lottie",
        iconKey: "user",
        permission: "classes.read",
      },
      {
        name: "إدارة الحصص",
        to: "/school/lectures",
        iconType: "lottie",
        iconKey: "lecture",
        permission: "lectures.read",
      },
      {
        name: "أوقات المعلمين",
        to: "/school/teacher-constraints",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        allPermissions: ["lectures.read", "teachers.read"],
      },
    ],
  },
  {
    title: "إعدادات النظام",
    items: [
      {
        name: "إعدادات المدرسة",
        to: "/school/settings",
        iconType: "mui",
        iconKey: "SettingsRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "schoolSettings.read",
      },
      {
        name: "طلب حذف المدرسة بالكامل",
        to: "/school/delete-request",
        iconType: "mui",
        iconKey: "DeleteForeverRounded",
        roles: [ROLES.OWNER],
      },
    ],
  },
  {
    title: "التقييم والاختبارات",
    items: [
      {
        name: "توزيع الدرجات",
        to: "/school/gradesCriteria",
        iconType: "lottie",
        iconKey: "gradesCriteria",
        gradingSystem: "non-ministry",
        permission: "gradesCriteria.read",
      },
      {
        name: "السجل السنوي",
        to: "/school/grade-register",
        iconType: "mui",
        iconKey: "FactCheckRounded",
        gradingSystem: "ministry",
      },
      {
        name: "إدارة الاختبارات",
        to: "/school/exams",
        iconType: "lottie",
        iconKey: "exams",
        permission: "exams.read",
      },
      {
        name: "إدارة المشروعات",
        to: "/school/projects",
        iconType: "lottie",
        iconKey: "projects",
        permission: "projects.read",
      },
    ],
  },
  {
    title: "الخدمات والمتابعة",
    items: [
      {
        name: "إدارة حضور الطلاب",
        to: "/school/attendance",
        iconType: "lottie",
        iconKey: "absence",
        permission: "attendance.read",
      },
      {
        // الطرف الآخر من إشعار الغياب. بدونها تسأل المدرسة ولا تسمع،
        // وتكتب الأسرة ولا تُجاب.
        name: "أعذار الغياب",
        to: "/school/absence-excuses",
        iconType: "mui",
        iconKey: "FactCheckRounded",
        permission: "attendance.read",
      },
      {
        name: "استئذان الطلاب",
        to: "/school/early-leaves",
        iconType: "mui",
        iconKey: "ScheduleRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "attendance.edit",
      },
      {
        name: "سجل الفصل",
        to: "/school/class-record",
        iconType: "mui",
        iconKey: "TableChartRounded",
        permission: "attendance.read",
      },
      {
        // أيام الدراسة عن بُعد، وحصص كل فصل وروابطها، وروابط المعلمين.
        name: "التعليم عن بُعد",
        to: "/school/remote-learning",
        iconType: "mui",
        iconKey: "LaptopChromebookRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "lectures.read",
      },
      {
        name: "إحصائيات المنصة",
        to: "/school/platform-stats",
        iconType: "mui",
        iconKey: "BarChartRounded",
        roles: SCHOOL_ADMIN_ROLES,
        anyPermissions: ["lectures.read", "preparation.read"],
      },
      {
        name: "حضور المعلمين",
        to: "/school/teacher-attendance",
        iconType: "mui",
        iconKey: "HowToRegRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "teacherAttendance.read",
      },
      {
        // الشرح كان يُخزَّن ولا يُعرض في أي شاشة، فلا قرار يُبنى عليه.
        name: "أعذار التأخير",
        to: "/school/late-reasons",
        iconType: "mui",
        iconKey: "ScheduleRounded",
        permission: "teacherAttendance.read",
      },
      {
        name: "أعذار غياب المعلمين",
        to: "/school/teacher-absence-excuses",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        permission: "teacherAttendance.read",
      },
      {
        // ما يراه المشرف حين ينظر داخل الفصل. الحصة، لا اليوم: معلمة
        // تبصم في موعدها وتصل الحصة الرابعة متأخرة.
        name: "جولة الفصول",
        to: "/school/class-round",
        iconType: "mui",
        iconKey: "TourRounded",
        permission: "duty.read",
      },
      {
        name: "سجل ملاحظات الحصص",
        to: "/school/lesson-observations",
        iconType: "mui",
        iconKey: "FactCheckRounded",
        permission: "duty.read",
      },
      {
        name: "حضور الموظفين",
        to: "/school/staff-attendance",
        iconType: "mui",
        iconKey: "HowToRegRounded",
        permission: "staffAttendance.read",
      },
      {
        name: "أعذار تأخير الموظفين",
        to: "/school/staff-late-reasons",
        iconType: "mui",
        iconKey: "ScheduleRounded",
        permission: "staffAttendance.read",
      },
      {
        name: "استئذانات الموظفين",
        to: "/school/staff-leave-requests",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        permission: "staffAttendance.read",
      },
      {
        name: "أعذار غياب الموظفين",
        to: "/school/staff-absence-excuses",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        permission: "staffAttendance.read",
      },
      {
        name: "حضوري",
        to: "/staff-attendance",
        iconType: "mui",
        iconKey: "HowToRegRounded",
        roles: PERSONAL_STAFF_ROLES,
      },
      {
        name: "استئذاناتي",
        to: "/staff-leave-requests",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        roles: PERSONAL_STAFF_ROLES,
      },
      {
        name: "أعذار الغياب",
        to: "/staff-absence-excuses",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        roles: PERSONAL_STAFF_ROLES,
      },
      {
        name: "حصص الاحتياط",
        to: "/school/my-cover",
        iconType: "mui",
        iconKey: "ShieldRounded",
        roles: PERSONAL_STAFF_ROLES,
      },
      {
        name: "الانتظار والمناوبة",
        to: "/school/duty",
        iconType: "mui",
        iconKey: "ShieldRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "duty.read",
      },
      {
        name: "طلبات الاستئذان",
        to: "/school/leave-requests",
        iconType: "mui",
        iconKey: "EventBusyRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "duty.read",
      },
      {
        name: "تقرير الانتظار",
        to: "/school/cover-report",
        iconType: "mui",
        iconKey: "InsightsRounded",
        roles: SCHOOL_ADMIN_ROLES,
        permission: "duty.read",
      },
      {
        name: "سجل المتابعة اليومي",
        to: "/school/daily-tracking",
        iconType: "mui",
        iconKey: "InsightsRounded",
        allowRoles: ACADEMIC_ADMIN_ROLES,
        permission: "dailyTracking.read",
      },
      {
        name: "إدارة التحضير",
        to: "/school/preparation",
        iconType: "lottie",
        iconKey: "preparation",
        permission: "preparation.read",
      },
      {
        name: "إدارة المكتبة",
        to: "/school/library",
        iconType: "lottie",
        iconKey: "books",
        permission: "library.read",
      },
    ],
  },
  {
    title: "الماليات والحسابات",
    items: [
      {
        name: "السجلات المالية",
        to: "/financial/all-records",
        iconType: "mui",
        iconKey: "FolderCopyOutlined",
        permission: "financial.read",
      },
      {
        name: "مصاريف الطلاب",
        to: "/financial/records",
        iconType: "mui",
        iconKey: "AccountBalanceWallet",
        permission: "financial.read",
      },
      {
        name: "الباص",
        to: "/financial/bus",
        iconType: "mui",
        iconKey: "DirectionsBus",
        permission: "financial.read",
      },
      {
        name: "الرحلات",
        to: "/financial/trips",
        iconType: "mui",
        iconKey: "Route",
        permission: "financial.read",
      },
      {
        name: "الرسوم الإضافية",
        to: "/financial/additional-fees",
        iconType: "mui",
        iconKey: "AddCardRounded",
        permission: "financial.read",
      },
      {
        name: "إعدادات الرسوم",
        to: "/financial/fee-configs",
        iconType: "mui",
        iconKey: "ReceiptLong",
        permission: "financial.read",
      },
      {
        name: "خطط التقسيط",
        to: "/financial/installment-plans",
        iconType: "mui",
        iconKey: "ViewList",
        permission: "financial.read",
      },
      {
        name: "الخصومات",
        to: "/financial/discounts",
        iconType: "mui",
        iconKey: "LocalOffer",
        permission: "financial.read",
      },
      {
        name: "البنود بالقطعة",
        to: "/financial/fee-items",
        iconType: "mui",
        iconKey: "CheckroomRounded",
        permission: "financial.read",
      },
    ],
  },
  {
    title: "المصروفات",
    items: [
      {
        name: "المصروفات",
        to: "/expenses",
        iconType: "mui",
        iconKey: "MoneyOff",
        permission: "expenses.read",
      },
      {
        name: "تصنيفات المصروفات",
        to: "/expenses/categories",
        iconType: "mui",
        iconKey: "CategoryIcon",
        permission: "expenses.read",
      },
    ],
  },
];

const hasRulePermission = (spec, permissions) => {
  const [module, operation = "read"] = String(spec).split(".");
  return Boolean(permissions?.[module]?.[operation]);
};

export const canViewSidebarItem = (item, { role, isMinistry, permissions }) => {
  if (item.excludeRoles && item.excludeRoles.includes(role)) return false;
  if (item.roles && !item.roles.includes(role)) return false;
  if (item.gradingSystem === "ministry" && !isMinistry) return false;
  if (item.gradingSystem === "non-ministry" && isMinistry) return false;
  if (item.allowRoles && item.allowRoles.includes(role)) return true;

  if (item.permission) {
    return hasRulePermission(item.permission, permissions);
  }
  if (item.anyPermissions) {
    return item.anyPermissions.some((spec) => hasRulePermission(spec, permissions));
  }
  if (item.allPermissions) {
    return item.allPermissions.every((spec) => hasRulePermission(spec, permissions));
  }
  return true;
};

export const getMenuCategoriesForRole = (role) => {
  if (role === ROLES.STAFF) {
    /*
     * Service staff reach their own attendance and nothing else — every
     * other route answers 403 for them — so the sidebar offers only that.
     */
    return STAFF_MENU_CATEGORIES;
  }
  if (role === ROLES.TEACHER) {
    /*
     * روابط المعلم تطابق مسارات بوابته. الصلاحيات المخزنة لا تتجاوز
     * حارس أدوار الإدارة، لذلك لا نعرض روابط إدارية تؤدي إلى 403.
     */
    return TEACHER_MENU_CATEGORIES;
  }
  return ADMIN_MENU_CATEGORIES;
};

export const buildSidebarCategories = ({
  role,
  isMinistry,
  permissions,
  muiIcons = {},
  lottieIcons = {},
}) =>
  getMenuCategoriesForRole(role).map((category) => ({
    title: category.title,
    items: category.items.map((item) => {
      const show = canViewSidebarItem(item, { role, isMinistry, permissions });
      if (item.iconType === "mui") {
        return {
          name: item.name,
          to: item.to,
          iconType: "mui",
          Icon: muiIcons[item.iconKey],
          show,
        };
      }
      return {
        name: item.name,
        to: item.to,
        icon: lottieIcons[item.iconKey],
        show,
      };
    }),
  }));
