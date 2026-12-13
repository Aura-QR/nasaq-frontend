import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowBackRounded,
  MenuBookRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import {
  formatDateTime,
  getClassData,
  getSlotLabel,
  getSubjectData,
} from "../teacherDashboard.logic";
import { EmptyState, SectionCard } from "./DashboardPrimitives";

export default function RecentPreparationsSection({
  recentPreparations,
  onNavigate,
}) {
  return (
    <SectionCard
      title="آخر التحضيرات"
      subtitle="أحدث الملفات المرتبطة بحصصك"
    >
      {recentPreparations.length > 0 ? (
        <Stack spacing={1.2}>
          {recentPreparations.map(({ id, preparation, lecture }) => (
            <Paper
              key={id}
              elevation={0}
              sx={{
                p: { xs: 1.4, sm: 1.6 },
                border: "1px solid rgba(36,74,112,0.07)",
                borderRadius: "16px",
                backgroundColor: "var(--color-white)",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1.2}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    noWrap
                    sx={{
                      color: "var(--color-navy-deep)",
                      fontSize: "14.5px",
                      fontWeight: 800,
                    }}
                  >
                    {lecture ? getSubjectData(lecture).label : "تحضير حصة"}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{ mt: 0.35, color: "var(--color-muted)", fontSize: "12.5px" }}
                  >
                    {lecture
                      ? `${getClassData(lecture).name} • ${getSlotLabel(lecture)}`
                      : "بيانات الحصة غير مكتملة"}
                  </Typography>
                  <Typography
                    sx={{
                      mt: 0.35,
                      color: "var(--color-muted)",
                      fontSize: "11.5px",
                      fontWeight: 600,
                    }}
                  >
                    {formatDateTime(preparation)}
                  </Typography>
                </Box>

                <Tooltip title="فتح التحضير">
                  <IconButton
                    type="button"
                    onClick={() => onNavigate(`/teacher/preparations/${id}`)}
                    sx={{
                      width: 38,
                      height: 38,
                      flexShrink: 0,
                      color: "var(--color-navy)",
                      backgroundColor: "rgba(36,74,112,0.055)",
                      border: "1px solid rgba(36,74,112,0.10)",
                      borderRadius: "11px",
                      "&:hover": { backgroundColor: "rgba(36,74,112,0.12)" },
                    }}
                  >
                    <VisibilityRounded sx={{ fontSize: 20 }} />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Paper>
          ))}

          <Button
            type="button"
            onClick={() => onNavigate("/teacher/preparations")}
            endIcon={<ArrowBackRounded />}
            sx={{
              alignSelf: "flex-start",
              color: "var(--color-navy)",
              fontSize: "13px",
              fontWeight: 800,
              textTransform: "none",
            }}
          >
            جميع التحضيرات
          </Button>
        </Stack>
      ) : (
        <EmptyState
          icon={<MenuBookRounded />}
          title="لا توجد تحضيرات بعد"
          description="ابدأ بإضافة تحضير لإحدى حصصك من الجدول."
          actionLabel="فتح الجدول"
          onAction={() => onNavigate("/teacher/schedule")}
        />
      )}
    </SectionCard>
  );
}
