import { useCallback, useMemo, useState } from "react";
import { Alert, Box, Button, Stack } from "@mui/material";
import {
  AddRounded,
  CalendarMonthRounded,
  EventAvailableRounded,
  EventBusyRounded,
  FactCheckRounded,
  GradeRounded,
  GroupsRounded,
  HowToRegRounded,
  LibraryBooksRounded,
  LocationOnRounded,
  MenuBookRounded,
  QuizRounded,
  RateReviewRounded,
  ScheduleRounded,
  WarningAmberRounded,
} from "@mui/icons-material";
import { useAuthUser, useSignOut } from "react-auth-kit";
import { useNavigate } from "react-router-dom";

import AnnouncementCarousel from "@/components/Announcements/AnnouncementCarousel";
import RemoteLessonsCard from "@/components/RemoteLessons/RemoteLessonsCard";
import useGradingSystem from "@/utils/hooks/useGradingSystem";

import {
  DATE_LOCALE,
  buildAttendancePath,
  getGreetingForHour,
  getPreparationId,
} from "./teacherDashboard.logic";
import useTeacherDashboardData from "./useTeacherDashboardData";
import { DashboardSkeleton } from "./sections/DashboardPrimitives";
import TeacherHeroHeader from "./sections/TeacherHeroHeader";
import TeacherStatsGrid from "./sections/TeacherStatsGrid";
import QuickToolsSection from "./sections/QuickToolsSection";
import PendingCorrectionsSection from "./sections/PendingCorrectionsSection";
import TodayScheduleSection from "./sections/TodayScheduleSection";
import RecentPreparationsSection from "./sections/RecentPreparationsSection";
import EvaluationsSummarySection from "./sections/EvaluationsSummarySection";
import ClassesAndCompletionSection from "./sections/ClassesAndCompletionSection";

const TeacherDashboard = () => {
  const gradingSystem = useGradingSystem();
  const navigate = useNavigate();
  const getAuthUser = useAuthUser();
  const signOut = useSignOut();

  const authRoot = getAuthUser?.() || {};
  const currentUser = authRoot?.user || authRoot;

  const {
    teacherId,
    teacherName,
    loading,
    refreshing,
    error,
    loadDashboard,
    enrichedLectures,
    todayLectures,
    preparedLectures,
    unpreparedLectures,
    completionRate,
    nextLecture,
    recentPreparations,
    classRows,
    currentExams,
    currentProjects,
    pendingProjectCorrections,
    pendingCorrections,
    recentEvaluations,
    pendingLateness,
    pendingAbsenceDays,
    pendingObservations,
  } = useTeacherDashboardData(authRoot, currentUser);

  const [hasAnnouncements, setHasAnnouncements] = useState(false);

  const openAttendance = useCallback(
    (lecture) => {
      navigate(buildAttendancePath(lecture));
    },
    [navigate]
  );

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(DATE_LOCALE, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());
    } catch {
      return "اليوم";
    }
  }, []);

  const greeting = useMemo(() => getGreetingForHour(new Date().getHours()), []);

  const stats = useMemo(
    () => [
      {
        title: "حصص اليوم",
        value: todayLectures.length,
        helper:
          todayLectures.length > 0
            ? `${todayLectures.filter((lecture) =>
                Boolean(getPreparationId(lecture.dashboardPreparation))
              ).length} منها محضّرة`
            : "لا توجد حصص اليوم",
        icon: <CalendarMonthRounded />,
      },
      {
        title: "إجمالي الحصص",
        value: enrichedLectures.length,
        helper: "في جدولك الدراسي الحالي",
        icon: <ScheduleRounded />,
      },
      {
        title: "حصص محضّرة",
        value: preparedLectures.length,
        helper:
          unpreparedLectures.length > 0
            ? `${unpreparedLectures.length} حصة تحتاج تحضير`
            : "كل الحصص لديها تحضير",
        icon: <EventAvailableRounded />,
      },
      {
        title: "تسليمات تحتاج تصحيح",
        value: pendingProjectCorrections.length,
        helper:
          pendingProjectCorrections.length > 0
            ? "تسليمات مشروعات غير مصححة"
            : "لا توجد تسليمات منتظرة",
        icon: <FactCheckRounded />,
      },
    ],
    [
      todayLectures,
      enrichedLectures.length,
      preparedLectures.length,
      unpreparedLectures.length,
      pendingProjectCorrections.length,
    ]
  );

  const quickTools = useMemo(
    () => [
      {
        title: "جدولي الدراسي",
        description: "شاهد جميع حصص الأسبوع والتحضيرات المرتبطة بها",
        icon: <ScheduleRounded />,
        onClick: () => navigate("/teacher/schedule"),
      },
      {
        title: "حضور الطلاب",
        description: todayLectures.length
          ? "ابدأ تسجيل حضور وغياب طلاب حصص اليوم"
          : "راجع سجلات حضور وغياب الطلاب",
        icon: <HowToRegRounded />,
        onClick: () => {
          if (todayLectures[0]) {
            openAttendance(todayLectures[0]);
            return;
          }
          navigate("/teacher/attendance");
        },
      },
      {
        title: "تسجيل حضوري",
        description: pendingLateness
          ? `لديك تأخير اليوم${
              Number.isFinite(Number(pendingLateness?.lateMinutes))
                ? ` (${pendingLateness.lateMinutes} دقيقة)`
                : ""
            } ويحتاج توضيح السبب`
          : "سجل حضورك الشخصي باستخدام الموقع الجغرافي وشبكة المدرسة",
        icon: pendingLateness ? <WarningAmberRounded /> : <LocationOnRounded />,
        badge: pendingLateness ? "سبب التأخير مطلوب" : "",
        urgent: Boolean(pendingLateness),
        onClick: () => navigate("/teacher/check-in"),
      },
      {
        title: "غيابي وأعذاري",
        description: pendingAbsenceDays.length
          ? `لديك ${pendingAbsenceDays.length} ${pendingAbsenceDays.length === 1 ? "يوم غياب يحتاج عذرًا" : "أيام غياب تحتاج عذرًا"}`
          : "لا توجد أيام غياب تحتاج عذرًا حاليًا",
        icon: <EventBusyRounded />,
        badge: pendingAbsenceDays.length
          ? `${pendingAbsenceDays.length} بانتظار العذر`
          : "",
        urgent: pendingAbsenceDays.length > 0,
        onClick: () => navigate("/teacher/absence-excuses"),
      },
      {
        title: "ملاحظات على حصصي",
        description: pendingObservations.length
          ? `${pendingObservations.length} ملاحظة من الإدارة تنتظر ردك`
          : "راجع ملاحظات الإدارة المسجلة أثناء جولات الفصول",
        icon: <RateReviewRounded />,
        badge: pendingObservations.length
          ? `${pendingObservations.length} بانتظار الرد`
          : "",
        urgent: pendingObservations.length > 0,
        onClick: () => navigate("/teacher/observations"),
      },
      {
        title: "الاستئذان والانتظار",
        description: "قدّم طلب استئذان وتابع حالته وحصص الانتظار المكلف بها",
        icon: <EventAvailableRounded />,
        onClick: () => navigate("/teacher/duty"),
      },
      {
        title: "تحضيراتي",
        description: "راجع ملفات التحضير الحالية وافتح تفاصيلها",
        icon: <MenuBookRounded />,
        onClick: () => navigate("/teacher/preparations"),
      },
      {
        title: "إضافة تحضير",
        description: "اختر الحصة من الجدول ثم ابدأ رفع ملف التحضير",
        icon: <AddRounded />,
        onClick: () => navigate("/teacher/schedule?mode=prepare"),
      },
      {
        title: "اختباراتي",
        description: `${currentExams.length} اختبار • التصحيح من تفاصيل الاختبار`,
        icon: <QuizRounded />,
        onClick: () => navigate("/teacher/exams"),
      },
      ...(gradingSystem === "ministry"
        ? [
            {
              title: "السجل السنوي",
              description: "راجع درجات الطلاب والأعمال والتقييمات التحريرية",
              icon: <GradeRounded />,
              onClick: () => navigate("/teacher/grade-register"),
            },
          ]
        : []),
      {
        title: "تصحيح المشروعات",
        description: `${pendingProjectCorrections.length} تسليم يحتاج تصحيح من ${currentProjects.length} مشروع`,
        icon: <FactCheckRounded />,
        onClick: () => navigate("/teacher/grading/projects"),
      },
      {
        title: "المكتبة",
        description: "افتح المصادر والروابط التعليمية المتاحة",
        icon: <LibraryBooksRounded />,
        onClick: () => navigate("/teacher/library"),
      },
      {
        title: "فصولي وطلابي",
        description: `${classRows.length} فصل مرتبط بحسابك`,
        icon: <GroupsRounded />,
        onClick: () => navigate("/teacher/classes"),
      },
    ],
    [
      navigate,
      openAttendance,
      gradingSystem,
      todayLectures,
      pendingLateness,
      pendingAbsenceDays.length,
      pendingObservations.length,
      currentExams.length,
      currentProjects.length,
      pendingProjectCorrections.length,
      classRows.length,
    ]
  );

  const handleLogout = () => {
    signOut();
    localStorage.removeItem("permissions");
    navigate("/login", { replace: true });
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <Box
      dir="rtl"
      sx={{
        minHeight: "100vh",
        color: "var(--color-text)",
        backgroundColor: "var(--color-page)",
        backgroundImage: `
          radial-gradient(circle at 8% 8%, rgba(211,164,79,0.07), transparent 24%),
          radial-gradient(circle at 92% 4%, rgba(36,74,112,0.08), transparent 25%)
        `,
      }}
    >
      <Box
        component="main"
        sx={{
          width: "100%",
          maxWidth: "1680px",
          mx: "auto",
          px: { xs: 2, sm: 3, md: 4, lg: 5 },
          py: { xs: 2, sm: 2.5, md: 3.5 },
        }}
      >
        {error && (
          <Alert
            severity="error"
            action={
              teacherId ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => loadDashboard()}
                  sx={{ fontSize: "12.5px", fontWeight: 700 }}
                >
                  إعادة المحاولة
                </Button>
              ) : null
            }
            sx={{ mb: 2, borderRadius: "16px", fontSize: "13.5px", py: 1, px: 2 }}
          >
            {error}
          </Alert>
        )}

        <TeacherHeroHeader
          greeting={greeting}
          teacherName={teacherName}
          todayLabel={todayLabel}
          nextLecture={nextLecture}
          hasAnnouncements={hasAnnouncements}
          refreshing={refreshing}
          onOpenProfile={() => navigate("/teacher/profile")}
          onRefresh={() => loadDashboard({ silent: true })}
          onLogout={handleLogout}
          onPrepareLecture={() => navigate("/teacher/schedule?mode=prepare")}
          onOpenSchedule={() => navigate("/teacher/schedule")}
        />

        {/* أيام التعليم عن بُعد: حصص اليوم ورابط الحصة الثابت، تحت الترحيب. */}
        <RemoteLessonsCard role="TEACHER" />

        {/* Standalone announcement: separate from the compact teacher header. */}
        <Box sx={{ display: hasAnnouncements ? "block" : "none", mb: { xs: 2, md: 2.5 } }}>
          <AnnouncementCarousel
            compact
            onHasAnnouncements={setHasAnnouncements}
            sx={{ width: "100%" }}
          />
        </Box>

        <TeacherStatsGrid stats={stats} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "minmax(0, 1.4fr) minmax(360px, 0.6fr)",
            },
            gap: { xs: 2, md: 3 },
          }}
        >
          <Stack spacing={{ xs: 2, md: 3 }}>
            <QuickToolsSection quickTools={quickTools} />

            <PendingCorrectionsSection
              pendingCorrections={pendingCorrections}
              onNavigate={navigate}
            />

            <TodayScheduleSection
              todayLectures={todayLectures}
              onOpenAttendance={openAttendance}
              onNavigate={navigate}
            />
          </Stack>

          <Stack spacing={{ xs: 2, md: 3 }}>
            <RecentPreparationsSection
              recentPreparations={recentPreparations}
              onNavigate={navigate}
            />

            <EvaluationsSummarySection
              examsCount={currentExams.length}
              projectsCount={currentProjects.length}
              pendingProjectCorrectionsCount={pendingProjectCorrections.length}
              recentEvaluations={recentEvaluations}
              onNavigate={navigate}
            />

            <ClassesAndCompletionSection
              classRows={classRows}
              completionRate={completionRate}
              totalLecturesCount={enrichedLectures.length}
              unpreparedLecturesCount={unpreparedLectures.length}
            />
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

export default TeacherDashboard;
