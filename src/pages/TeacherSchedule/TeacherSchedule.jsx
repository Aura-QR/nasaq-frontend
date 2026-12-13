import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowBackRounded,
  CalendarMonthRounded,
  EventAvailableRounded,
  GroupsRounded,
  RefreshRounded,
  ScheduleRounded,
} from "@mui/icons-material";
import { useAuthUser } from "react-auth-kit";
import { useNavigate, useSearchParams } from "react-router-dom";

import nasaqLogo from "../../images/wadq-logo.png";
import NotificationBell from "@/components/Notifications/NotificationBell";

import useTeacherScheduleData from "./useTeacherScheduleData";
import ScheduleStatCard from "./sections/ScheduleStatCard";
import DutySupervisorBanner from "./sections/DutySupervisorBanner";
import ScheduleFilterBar from "./sections/ScheduleFilterBar";
import WeeklyScheduleGrid from "./sections/WeeklyScheduleGrid";
import PreparationPickerView from "./sections/PreparationPickerView";

const TeacherSchedule = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const getAuthUser = useAuthUser();

  const authRoot = getAuthUser?.() || {};
  const currentUser = authRoot?.user || authRoot;

  const schedule = useTeacherScheduleData({
    authRoot,
    currentUser,
    searchParams,
    navigate,
  });

  if (schedule.isPreparationMode) {
    return (
      <PreparationPickerView
        weekStart={schedule.weekStart}
        loading={schedule.loading}
        refreshing={schedule.refreshing}
        error={schedule.error}
        onBackToDashboard={() => navigate("/teacher/dashboard")}
        onRefresh={() => schedule.loadSchedule({ silent: true })}
        search={schedule.search}
        setSearch={schedule.setSearch}
        subjectFilter={schedule.subjectFilter}
        setSubjectFilter={schedule.setSubjectFilter}
        classFilter={schedule.classFilter}
        setClassFilter={schedule.setClassFilter}
        subjectOptions={schedule.subjectOptions}
        classOptions={schedule.classOptions}
        clearFilters={schedule.clearFilters}
        filteredLectures={schedule.filteredLectures}
        visibleCoverCount={schedule.visibleCoverCount}
        displayedDays={schedule.displayedDays}
        lecturesByDay={schedule.lecturesByDay}
        onOpenPreparation={schedule.openPreparation}
        selectedLecture={schedule.selectedLecture}
        uploadedFile={schedule.uploadedFile}
        submittingPreparation={schedule.submittingPreparation}
        fileInputRef={schedule.fileInputRef}
        onCloseDialog={schedule.closePreparationDialog}
        onChooseFile={schedule.choosePreparationFile}
        onSubmitPreparation={schedule.submitPreparationFromSchedule}
      />
    );
  }

  const hasActiveFilters = Boolean(
    schedule.search ||
      schedule.subjectFilter ||
      schedule.classFilter ||
      schedule.preparationFilter !== "all"
  );

  return (
    <Box
      dir="rtl"
      sx={{
        minHeight: "100dvh",
        bgcolor: (theme) => theme.palette.common.white,
        px: { xs: 0.7, md: 0.9 },
        py: { xs: 0.7, md: 0.75 },
      }}
    >
      <Box
        sx={{
          maxWidth: 1600,
          mx: "auto",
          "& .MuiChip-root": { minHeight: 20 },
          "& .MuiChip-label": { px: 0.75 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            position: "relative",
            overflow: "hidden",
            borderRadius: { xs: 2.2, md: 2.5 },
            color: (theme) => theme.palette.common.white,
            background:
              "linear-gradient(115deg, #173f64 0%, #245b86 58%, #2d6b99 100%)",
            px: { xs: 1.15, md: 1.35 },
            py: { xs: 0.8, md: 0.85 },
            mb: 0.7,
          }}
        >
          <Box
            sx={{
              position: "absolute",
              insetInlineStart: -90,
              top: -120,
              width: 310,
              height: 310,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,.09)",
            }}
          />

          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            spacing={1}
            sx={{ position: "relative", zIndex: 1 }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box
                sx={{
                  width: { xs: 38, md: 42 },
                  height: { xs: 38, md: 42 },
                  borderRadius: 2,
                  bgcolor: (theme) => theme.palette.common.white,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  boxShadow: "0 8px 18px rgba(8, 32, 54, .15)",
                }}
              >
                <Box
                  component="img"
                  src={nasaqLogo}
                  alt="نسق"
                  sx={{ width: "78%", height: "78%", objectFit: "contain" }}
                />
              </Box>

              <Box>
                <Chip
                  size="small"
                  label="بوابة المعلم"
                  icon={<ScheduleRounded />}
                  sx={{
                    mb: 0.15,
                    height: 22,
                    fontSize: 10,
                    bgcolor: "rgba(255, 216, 128, .13)",
                    color: "#ffdc8e",
                    border: "1px solid rgba(255, 220, 142, .28)",
                    fontWeight: 900,
                    "& .MuiChip-icon": { color: "#ffdc8e" },
                  }}
                />
                <Typography
                  sx={{
                    fontSize: { xs: 20, md: 24 },
                    fontWeight: 900,
                    lineHeight: 1.05,
                  }}
                >
                  جدولي الدراسي
                </Typography>
                <Typography
                  sx={{
                    color: "rgba(255,255,255,.75)",
                    mt: 0.15,
                    fontSize: { xs: 9.5, md: 10.25 },
                  }}
                >
                  تابع حصص الأسبوع والتحضيرات والحضور من مكان واحد
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
            >
              <Button
                variant="outlined"
                startIcon={<ArrowBackRounded />}
                onClick={() => navigate("/teacher/dashboard")}
                sx={{
                  color: (theme) => theme.palette.common.white,
                  borderColor: "rgba(255,255,255,.28)",
                  borderRadius: 1.8,
                  px: 1.1,
                  minHeight: 31,
                  fontSize: 10.5,
                  fontWeight: 900,
                  "&:hover": {
                    borderColor: "rgba(255,255,255,.55)",
                    bgcolor: "rgba(255,255,255,.06)",
                  },
                }}
              >
                لوحة التحكم
              </Button>

              <NotificationBell
                sx={{
                  width: 31,
                  height: 31,
                  color: (theme) => theme.palette.common.white,
                  border: "1px solid rgba(255,255,255,.28)",
                  borderRadius: 2.2,
                  "&:hover": { bgcolor: "rgba(255,255,255,.06)" },
                }}
              />

              <Tooltip title="تحديث الجدول">
                <span>
                  <IconButton
                    onClick={() => schedule.loadSchedule({ silent: true })}
                    disabled={schedule.refreshing}
                    sx={{
                      width: 31,
                      height: 31,
                      color: (theme) => theme.palette.common.white,
                      border: "1px solid rgba(255,255,255,.28)",
                      borderRadius: 1.8,
                    }}
                  >
                    {schedule.refreshing ? (
                      <CircularProgress size={17} color="inherit" />
                    ) : (
                      <RefreshRounded />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>
        </Paper>

        {schedule.error ? (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => schedule.loadSchedule()}
              >
                إعادة المحاولة
              </Button>
            }
            sx={{ mb: 1, py: 0.15, borderRadius: 2, fontSize: 12 }}
          >
            {schedule.error}
          </Alert>
        ) : null}

        <DutySupervisorBanner info={schedule.todaySupervisorInfo} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              lg: "repeat(4, minmax(0, 1fr))",
            },
            gap: 0.55,
            mb: 0.65,
          }}
        >
          <ScheduleStatCard
            title="إجمالي الحصص"
            value={schedule.enrichedLectures.length}
            helper="في جدولك الأسبوعي"
            icon={<ScheduleRounded />}
          />
          <ScheduleStatCard
            title="حصص اليوم"
            value={schedule.todayLectures.length + schedule.todayCoverCount}
            helper={
              schedule.todayCoverCount > 0
                ? `${schedule.todayCoverCount} احتياطي اليوم${
                    schedule.todayExcusedCount > 0
                      ? ` · ${schedule.todayExcusedCount} باستئذان`
                      : ""
                  }`
                : schedule.todayExcusedCount > 0
                  ? `${schedule.todayExcusedCount} حصة معفاة باستئذان`
                  : schedule.todayLectures.length
                    ? "الحصص المجدولة اليوم"
                    : "لا توجد حصص اليوم"
            }
            icon={<CalendarMonthRounded />}
            tone="green"
          />
          <ScheduleStatCard
            title="حصص محضّرة"
            value={schedule.preparedCount}
            helper={
              schedule.preparationCounts.draft
                ? `${schedule.preparationCounts.draft} مسودة · ${schedule.preparationCounts.none} تحتاج تحضير`
                : `${schedule.preparationCounts.none} تحتاج تحضير`
            }
            icon={<EventAvailableRounded />}
            tone="gold"
          />
          <ScheduleStatCard
            title="فصول مرتبطة"
            value={schedule.classOptions.length}
            helper="الفصول الموجودة في جدولك"
            icon={<GroupsRounded />}
            tone="blue"
          />
        </Box>

        <ScheduleFilterBar
          search={schedule.search}
          setSearch={schedule.setSearch}
          subjectFilter={schedule.subjectFilter}
          setSubjectFilter={schedule.setSubjectFilter}
          classFilter={schedule.classFilter}
          setClassFilter={schedule.setClassFilter}
          preparationFilter={schedule.preparationFilter}
          setPreparationFilter={schedule.setPreparationFilter}
          subjectOptions={schedule.subjectOptions}
          classOptions={schedule.classOptions}
        />

        <WeeklyScheduleGrid
          loading={schedule.loading}
          weekStart={schedule.weekStart}
          todayKey={schedule.todayKey}
          isCurrentWeek={schedule.isCurrentWeek}
          changeWeek={schedule.changeWeek}
          goToCurrentWeek={schedule.goToCurrentWeek}
          hasActiveFilters={hasActiveFilters}
          clearFilters={schedule.clearFilters}
          enrichedLecturesCount={schedule.enrichedLectures.length}
          filteredLecturesCount={schedule.filteredLectures.length}
          visibleCoverCount={schedule.visibleCoverCount}
          displayedDays={schedule.displayedDays}
          scheduleSlots={schedule.scheduleSlots}
          lecturesByDay={schedule.lecturesByDay}
          coverSlotsByDay={schedule.coverSlotsByDay}
          onOpenPreparation={schedule.openPreparation}
        />
      </Box>
    </Box>
  );
};

export default TeacherSchedule;
