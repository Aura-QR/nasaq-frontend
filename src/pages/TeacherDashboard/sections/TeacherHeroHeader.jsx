import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  ArrowBackRounded,
  LogoutRounded,
  RefreshRounded,
  ScheduleRounded,
} from "@mui/icons-material";

import nasaqLogo from "../../../images/wadq-logo.png";
import NotificationBell from "@/components/Notifications/NotificationBell";
import {
  getClassData,
  getSlotLabel,
  getSubjectData,
} from "../teacherDashboard.logic";

export default function TeacherHeroHeader({
  greeting,
  teacherName,
  todayLabel,
  nextLecture,
  hasAnnouncements,
  refreshing,
  onOpenProfile,
  onRefresh,
  onLogout,
  onPrepareLecture,
  onOpenSchedule,
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        mb: { xs: 1.5, md: 1.75 },
        p: { xs: 1.25, sm: 1.5, md: 1.6 },
        borderRadius: "22px",
        color: "var(--color-white)",
        background:
          "linear-gradient(135deg, var(--color-navy-deep), var(--color-navy) 58%, var(--color-navy-light))",
        boxShadow: "0 18px 42px rgba(18,47,77,0.18)",
        "&::before": {
          content: '""',
          position: "absolute",
          width: 320,
          height: 320,
          top: -180,
          left: -90,
          border: "1px solid rgba(242,215,146,0.18)",
          borderRadius: "50%",
        },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1.5}
        sx={{ position: "relative", zIndex: 2, mb: 0 }}
      >
        <Box
          sx={{
            height: { xs: 40, sm: 46 },
            minWidth: { xs: 68, sm: 88 },
            px: { xs: 1, sm: 1.25 },
            display: "grid",
            placeItems: "center",
            borderRadius: "13px",
            backgroundColor: "rgba(255,252,247,0.95)",
            border: "1px solid rgba(242,215,146,0.26)",
            boxShadow: "0 8px 20px rgba(8,25,43,0.14)",
          }}
        >
          <Box
            component="img"
            src={nasaqLogo}
            alt="شعار منصة نسق"
            sx={{
              width: { xs: 58, sm: 74 },
              height: { xs: 30, sm: 36 },
              objectFit: "contain",
            }}
          />
        </Box>

        <Box sx={{ minWidth: 0, flex: 1, textAlign: "right", mr: { xs: 0.5, md: 1.5 } }}>
          <Typography
            component="h1"
            sx={{
              color: (theme) => theme.palette.common.white,
              fontSize: { xs: 15, sm: 17, md: 20 },
              fontWeight: 900,
              lineHeight: 1.35,
            }}
          >
            {greeting}، {teacherName}
          </Typography>
          {!hasAnnouncements && (
            <Typography
              sx={{
                color: "rgba(255,255,255,.72)",
                fontSize: 12,
                mt: 0.25,
                display: { xs: "none", sm: "block" },
              }}
            >
              تابع حصصك وتحضيراتك من مكان واحد
            </Typography>
          )}
        </Box>

        <Stack direction="row" alignItems="center" gap={1}>
          <Stack
            direction="row"
            alignItems="center"
            gap={1.2}
            role="button"
            tabIndex={0}
            aria-label="فتح الملف الشخصي"
            onClick={onOpenProfile}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpenProfile();
              }
            }}
            sx={{
              minHeight: 44,
              px: { xs: 1, sm: 1.5 },
              borderRadius: "14px",
              backgroundColor: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              cursor: "pointer",
              transition: "background-color .18s ease, transform .18s ease",
              "&:hover": {
                backgroundColor: "rgba(255,255,255,0.15)",
                transform: "translateY(-1px)",
              },
              "&:focus-visible": {
                outline: "2px solid rgba(255,223,140,.85)",
                outlineOffset: 2,
              },
            }}
          >
            <Avatar
              sx={{
                width: 34,
                height: 34,
                color: "var(--color-navy-deep)",
                backgroundColor: "var(--color-gold-light)",
                fontSize: "15px",
                fontWeight: 800,
              }}
            >
              {String(teacherName).trim().charAt(0)}
            </Avatar>

            <Box sx={{ display: { xs: "none", sm: "block" }, maxWidth: 220 }}>
              <Typography
                noWrap
                sx={{ color: "var(--color-white)", fontSize: "13.5px", fontWeight: 800 }}
              >
                {teacherName}
              </Typography>
              <Typography
                sx={{ color: "rgba(255,255,255,0.68)", fontSize: "11.5px", fontWeight: 700 }}
              >
                حساب المعلم
              </Typography>
            </Box>
          </Stack>

          <NotificationBell
            sx={{
              width: 42,
              height: 42,
              color: "var(--color-white)",
              backgroundColor: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              "&:hover": { backgroundColor: "rgba(255,255,255,0.16)" },
            }}
          />

          <Tooltip title="تحديث البيانات">
            <span>
              <IconButton
                aria-label="تحديث البيانات"
                disabled={refreshing}
                onClick={onRefresh}
                sx={{
                  width: 42,
                  height: 42,
                  color: "var(--color-white)",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  "&:hover": { backgroundColor: "rgba(255,255,255,0.16)" },
                }}
              >
                {refreshing ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <RefreshRounded sx={{ fontSize: 22 }} />
                )}
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="تسجيل الخروج">
            <IconButton
              aria-label="تسجيل الخروج"
              onClick={onLogout}
              sx={{
                width: 42,
                height: 42,
                color: (theme) => theme.palette.brand.logoutTint,
                backgroundColor: "rgba(201,79,79,0.14)",
                border: "1px solid rgba(255,210,210,0.18)",
                "&:hover": { backgroundColor: "rgba(201,79,79,0.24)" },
              }}
            >
              <LogoutRounded sx={{ fontSize: 21 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack
        direction="column"
        alignItems="stretch"
        gap={0.5}
        sx={{ position: "relative", zIndex: 1, mt: { xs: 1, md: 1.25 } }}
      >
        <Stack
          direction="row"
          justifyContent="center"
          alignItems="center"
          gap={{ xs: 1, sm: 1.5 }}
          sx={{ width: "100%", flexWrap: "wrap" }}
        >
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={onPrepareLecture}
            sx={{
              minHeight: 42,
              px: { xs: 2, sm: 3 },
              borderRadius: "12px",
              color: "var(--color-navy-deep)",
              backgroundColor: "var(--color-gold-light)",
              fontSize: { xs: 12, sm: 13.5 },
              fontWeight: 800,
              textTransform: "none",
              whiteSpace: "nowrap",
              "&:hover": { backgroundColor: (theme) => theme.palette.brand.goldHover },
            }}
          >
            اختر حصة للتحضير
          </Button>
          <Button
            variant="outlined"
            endIcon={<ArrowBackRounded />}
            onClick={onOpenSchedule}
            sx={{
              minHeight: 42,
              px: { xs: 2, sm: 3 },
              borderRadius: "12px",
              color: (theme) => theme.palette.common.white,
              borderColor: "rgba(255,255,255,.35)",
              fontSize: { xs: 12, sm: 13.5 },
              fontWeight: 800,
              textTransform: "none",
              whiteSpace: "nowrap",
              "&:hover": {
                borderColor: "var(--color-gold-light)",
                backgroundColor: "rgba(255,255,255,.08)",
              },
            }}
          >
            عرض الجدول
          </Button>
        </Stack>

        {!hasAnnouncements && (
          <Paper
            elevation={0}
            sx={{
              width: { xs: "100%", md: "100%", lg: "100%" },
              p: { xs: 1.8, md: 2.2 },
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: "18px",
              color: "var(--color-white)",
              backgroundColor: "rgba(255,255,255,0.08)",
              backdropFilter: "blur(12px)",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <ScheduleRounded sx={{ color: "var(--color-gold-light)", fontSize: 22 }} />
              <Typography sx={{ fontSize: "14px", fontWeight: 800 }}>
                اليوم الدراسي
              </Typography>
            </Stack>

            <Typography
              sx={{
                mt: 0.5,
                color: "rgba(255,255,255,0.72)",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              {todayLabel}
            </Typography>

            <Divider sx={{ my: 1.2, borderColor: "rgba(255,255,255,0.14)" }} />

            {nextLecture ? (
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1.2}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      color: "rgba(255,255,255,0.65)",
                      fontSize: "11.5px",
                      fontWeight: 600,
                    }}
                  >
                    أول حصة في جدول اليوم
                  </Typography>
                  <Typography noWrap sx={{ mt: 0.4, fontSize: "15px", fontWeight: 800 }}>
                    {getSubjectData(nextLecture).name}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{ mt: 0.3, color: "rgba(255,255,255,0.70)", fontSize: "12.5px" }}
                  >
                    {getClassData(nextLecture).name}
                  </Typography>
                </Box>

                <Chip
                  label={getSlotLabel(nextLecture)}
                  size="small"
                  sx={{
                    flexShrink: 0,
                    height: 28,
                    color: "var(--color-navy-deep)",
                    backgroundColor: "var(--color-gold-light)",
                    fontSize: "12px",
                    fontWeight: 800,
                  }}
                />
              </Stack>
            ) : (
              <Typography
                sx={{ color: "rgba(255,255,255,0.78)", fontSize: "13.5px", fontWeight: 700 }}
              >
                لا توجد حصص مسجلة اليوم.
              </Typography>
            )}
          </Paper>
        )}
      </Stack>
    </Paper>
  );
}
