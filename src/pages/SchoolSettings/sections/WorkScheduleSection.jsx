import { AccessTimeRounded, InfoOutlined } from "@mui/icons-material";
import {
  Alert,
  Box,
  Checkbox,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { WEEK_DAYS } from "../schoolSettings.logic";

const timeInputSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: 46,
    borderRadius: "11px",
    backgroundColor: "var(--color-white)",
  },
  "& .MuiInputLabel-root": {
    fontSize: "10.5px",
    fontWeight: 700,
  },
};

const WorkScheduleSection = ({
  canEditAttendanceSettings,
  currentWorkSchedule,
  weeklySlots,
  workingDaysCount,
  saving,
  onUpdateDay,
}) => (
  <>
    <Box
      sx={{
        px: { xs: 1.4, md: 1.8 },
        py: 1.25,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1,
        background:
          "linear-gradient(135deg, rgba(36,74,112,0.035), rgba(255,255,255,0.9))",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box
          sx={{
            width: 40,
            height: 40,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            color: "var(--color-gold-dark)",
            backgroundColor: "var(--color-gold-soft)",
            borderRadius: "12px",
          }}
        >
          <AccessTimeRounded />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: { xs: "15px", md: "17px" },
              fontWeight: 900,
            }}
          >
            الجدول الأسبوعي والحصص
          </Typography>

          <Typography
            sx={{
              mt: 0.15,
              color: "var(--color-muted)",
              fontSize: "10px",
              lineHeight: 1.65,
            }}
          >
            حددي عدد الحصص لكل يوم عمل مع أوقات البداية والنهاية بشكل مستقل.
          </Typography>
        </Box>
      </Stack>

      <Chip
        label={`${weeklySlots} حصة أسبوعيًا — ${workingDaysCount} أيام عمل`}
        size="small"
        sx={{
          height: 29,
          color: "var(--color-navy-deep)",
          backgroundColor: "var(--color-gold-soft)",
          border: "1px solid rgba(211,164,79,0.22)",
          fontSize: "9.5px",
          fontWeight: 800,
        }}
      />
    </Box>

    <Box
      inert={!canEditAttendanceSettings}
      sx={{
        p: { xs: 1.35, md: 1.8 },
        opacity: canEditAttendanceSettings ? 1 : 0.6,
      }}
    >
      <Stack spacing={0.8}>
        {WEEK_DAYS.map(({ day, label }) => {
          const item = currentWorkSchedule.find((row) => row.day === day) || {
            day,
            isWorkingDay: false,
            startTime: null,
            endTime: null,
            periodsPerDay: null,
          };

          return (
            <Paper
              key={day}
              elevation={0}
              sx={{
                p: 1,
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "minmax(130px, 0.8fr) minmax(120px, 0.65fr) minmax(150px, 1fr) minmax(150px, 1fr)",
                },
                gap: 1,
                alignItems: "center",
                border: `1px solid ${
                  item.isWorkingDay
                    ? "rgba(211,164,79,0.22)"
                    : "rgba(36,74,112,0.08)"
                }`,
                borderRadius: "13px",
                backgroundColor: item.isWorkingDay
                  ? "rgba(251,240,216,0.26)"
                  : "rgba(36,74,112,0.018)",
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <Checkbox
                  checked={item.isWorkingDay}
                  onChange={(event) =>
                    onUpdateDay(day, { isWorkingDay: event.target.checked })
                  }
                  disabled={saving}
                  size="small"
                  sx={{
                    p: 0.4,
                    color: "rgba(36,74,112,0.35)",
                    "&.Mui-checked": { color: "var(--color-gold-dark)" },
                  }}
                />

                <Typography
                  sx={{
                    color: "var(--color-navy-deep)",
                    fontSize: "11px",
                    fontWeight: 900,
                  }}
                >
                  {label}
                </Typography>

                <Chip
                  size="small"
                  label={item.isWorkingDay ? "يوم عمل" : "إجازة"}
                  sx={{
                    height: 23,
                    fontSize: "8.5px",
                    fontWeight: 800,
                    color: item.isWorkingDay
                      ? "#1f805f"
                      : "var(--color-muted)",
                    backgroundColor: item.isWorkingDay
                      ? "rgba(39,150,111,0.1)"
                      : "rgba(36,74,112,0.05)",
                  }}
                />
              </Stack>

              <TextField
                type="number"
                label="عدد الحصص"
                value={item.periodsPerDay ?? ""}
                onChange={(event) =>
                  onUpdateDay(day, { periodsPerDay: event.target.value })
                }
                disabled={saving || !item.isWorkingDay}
                inputProps={{ min: 1, max: 10, step: 1 }}
                sx={timeInputSx}
              />

              <TextField
                type="time"
                label="بداية الدوام"
                value={item.startTime || ""}
                onChange={(event) =>
                  onUpdateDay(day, { startTime: event.target.value })
                }
                disabled={saving || !item.isWorkingDay}
                InputLabelProps={{ shrink: true }}
                inputProps={{ step: 60 }}
                sx={timeInputSx}
              />

              <TextField
                type="time"
                label="نهاية الدوام"
                value={item.endTime || ""}
                onChange={(event) =>
                  onUpdateDay(day, { endTime: event.target.value })
                }
                disabled={saving || !item.isWorkingDay}
                InputLabelProps={{ shrink: true }}
                inputProps={{ step: 60 }}
                sx={timeInputSx}
              />
            </Paper>
          );
        })}
      </Stack>

      <Alert
        severity="info"
        icon={<InfoOutlined />}
        sx={{
          mt: 1.15,
          py: 0.45,
          borderRadius: "13px",
          border: "1px solid rgba(36,74,112,0.1)",
          backgroundColor: "rgba(36,74,112,0.035)",
          color: "var(--color-navy-deep)",
          fontSize: "10px",
          lineHeight: 1.7,
        }}
      >
        السعة الأسبوعية للجدول = مجموع عدد الحصص المحدد لكل يوم عمل. يتم إرسال
        الأيام السبعة كاملة داخل <b>workSchedule</b>، ويحتوي كل يوم على{" "}
        <b>periodsPerDay</b>. وتظل القيمة العامة <b>periodsPerDay</b> قيمة
        افتراضية للتوافق مع الباك.
      </Alert>
    </Box>
  </>
);

export default WorkScheduleSection;
