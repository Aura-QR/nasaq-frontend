import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import {
  AddRounded,
  ArrowBackRounded,
  CalendarMonthRounded,
  HowToRegRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import {
  getClassData,
  getLectureId,
  getPreparationId,
  getSlotLabel,
  getSubjectData,
} from "../teacherDashboard.logic";
import { EmptyState, SectionCard } from "./DashboardPrimitives";

export default function TodayScheduleSection({
  todayLectures,
  onOpenAttendance,
  onNavigate,
}) {
  return (
    <SectionCard
      title="جدول اليوم"
      subtitle="حصص اليوم وحالة التحضير لكل حصة"
      action={
        <Button
          endIcon={<ArrowBackRounded />}
          onClick={() => onNavigate("/teacher/schedule")}
          sx={{
            color: "var(--color-navy)",
            fontSize: "13px",
            fontWeight: 800,
            textTransform: "none",
          }}
        >
          الجدول كاملًا
        </Button>
      }
    >
      {todayLectures.length > 0 ? (
        <Stack spacing={1.2}>
          {todayLectures.map((lecture) => {
            const preparation = lecture.dashboardPreparation;
            const hasPreparation = Boolean(getPreparationId(preparation));

            return (
              <Paper
                key={getLectureId(lecture)}
                elevation={0}
                sx={{
                  p: { xs: 1.4, sm: 1.8 },
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr auto",
                    sm: "120px 1fr auto",
                  },
                  alignItems: "center",
                  gap: 1.5,
                  border: "1px solid rgba(36,74,112,0.07)",
                  borderRadius: "16px",
                  backgroundColor: "var(--color-white)",
                }}
              >
                <Chip
                  label={getSlotLabel(lecture)}
                  size="small"
                  sx={{
                    display: { xs: "none", sm: "inline-flex" },
                    height: 28,
                    color: "var(--color-navy-deep)",
                    backgroundColor: "rgba(36,74,112,0.06)",
                    fontSize: "12px",
                    fontWeight: 800,
                  }}
                />

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    noWrap
                    sx={{
                      color: "var(--color-navy-deep)",
                      fontSize: "15px",
                      fontWeight: 800,
                    }}
                  >
                    {getSubjectData(lecture).label}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{ mt: 0.35, color: "var(--color-muted)", fontSize: "12.5px" }}
                  >
                    {getClassData(lecture).name} • {getSlotLabel(lecture)}
                  </Typography>
                </Box>

                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="flex-end"
                  flexWrap="wrap"
                  gap={0.8}
                >
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    startIcon={<HowToRegRounded />}
                    onClick={() => onOpenAttendance(lecture)}
                    sx={{
                      minHeight: 38,
                      px: 1.5,
                      borderRadius: "11px",
                      color: "var(--color-navy)",
                      borderColor: "rgba(36,74,112,0.22)",
                      backgroundColor: "rgba(36,74,112,0.025)",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      textTransform: "none",
                      "& .MuiButton-startIcon": { marginLeft: "6px", marginRight: 0 },
                      "& svg": { fontSize: "16px !important" },
                      "&:hover": {
                        backgroundColor: "rgba(36,74,112,0.07)",
                        borderColor: "var(--color-navy)",
                      },
                    }}
                  >
                    حضور الطلاب
                  </Button>

                  <Button
                    type="button"
                    size="small"
                    variant={hasPreparation ? "contained" : "outlined"}
                    startIcon={hasPreparation ? <VisibilityRounded /> : <AddRounded />}
                    onClick={() => {
                      if (hasPreparation) {
                        onNavigate(`/teacher/preparations/${getPreparationId(preparation)}`);
                        return;
                      }
                      const lectureId = getLectureId(lecture);
                      onNavigate(
                        lectureId
                          ? `/teacher/schedule?mode=prepare&lectureId=${lectureId}`
                          : "/teacher/schedule?mode=prepare"
                      );
                    }}
                    sx={{
                      minHeight: 38,
                      px: 1.5,
                      borderRadius: "11px",
                      color: hasPreparation ? "var(--color-white)" : "var(--color-navy)",
                      backgroundColor: (theme) =>
                        hasPreparation ? theme.palette.brand.successMain : "transparent",
                      borderColor: "rgba(36,74,112,0.22)",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      textTransform: "none",
                      "& .MuiButton-startIcon": { marginLeft: "6px", marginRight: 0 },
                      "& svg": { fontSize: "16px !important" },
                      "&:hover": {
                        backgroundColor: (theme) =>
                          hasPreparation
                            ? theme.palette.brand.successHover
                            : "rgba(36,74,112,0.07)",
                      },
                    }}
                  >
                    {hasPreparation ? "فتح التحضير" : "إضافة تحضير"}
                  </Button>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      ) : (
        <EmptyState
          icon={<CalendarMonthRounded />}
          title="لا توجد حصص اليوم"
          description="يمكنك فتح الجدول الكامل لمراجعة حصص باقي الأسبوع."
          actionLabel="عرض الجدول"
          onAction={() => onNavigate("/teacher/schedule")}
        />
      )}
    </SectionCard>
  );
}
