import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { SaveRounded, SettingsRounded } from "@mui/icons-material";
import { pageCardSx } from "../attendanceAdmin.logic";

export default function AttendanceSettingsTab({
  loading,
  saving,
  enabled,
  onToggleEnabled,
  schoolLocationConfigured,
  onOpenSchoolSettings,
  onSave,
  labels,
}) {
  if (loading) {
    return (
      <Paper elevation={0} sx={{ ...pageCardSx, p: 4, display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Paper>
    );
  }

  return (
    <Stack spacing={1.5}>
      <Paper elevation={0} sx={{ ...pageCardSx, p: { xs: 1.5, md: 2 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          gap={1.5}
        >
          <Box>
            <Typography sx={{ color: "#122F4D", fontSize: 15, fontWeight: 900 }}>
              {labels.toggleTitle}
            </Typography>
            <Typography sx={{ mt: 0.25, color: "#708198", fontSize: 10, lineHeight: 1.7 }}>
              {labels.toggleDescription}
            </Typography>
          </Box>

          <FormControlLabel
            control={
              <Switch
                checked={enabled}
                onChange={(event) => onToggleEnabled(event.target.checked)}
              />
            }
            label={enabled ? "مفعّل" : "متوقف"}
          />
        </Stack>

        {enabled && !schoolLocationConfigured && (
          <Alert severity="warning" sx={{ mt: 1.2, borderRadius: "12px" }}>
            موقع المدرسة غير مضبوط. اضبطه من «إعدادات المدرسة» أولًا ثم فعّل تسجيل الحضور.
          </Alert>
        )}
      </Paper>

      <Paper elevation={0} sx={{ ...pageCardSx, p: { xs: 1.5, md: 2 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          gap={1.2}
        >
          <Box>
            <Typography sx={{ color: "#122F4D", fontSize: 14, fontWeight: 900 }}>
              إعدادات الموقع والحضور المشتركة
            </Typography>
            <Typography sx={{ mt: 0.25, color: "#708198", fontSize: 10, lineHeight: 1.7 }}>
              يتم تعديل الموقع، نصف قطر القبول، شبكة المدرسة وجدول الدوام من إعدادات المدرسة فقط حتى تستخدمها كل فئات الحضور بنفس القيم.
            </Typography>
          </Box>

          <Button
            type="button"
            variant="outlined"
            onClick={onOpenSchoolSettings}
            startIcon={<SettingsRounded />}
            sx={{ borderRadius: "11px", whiteSpace: "nowrap" }}
          >
            فتح إعدادات المدرسة
          </Button>
        </Stack>
      </Paper>

      <Stack direction="row" justifyContent="flex-end">
        <Button
          onClick={onSave}
          disabled={saving}
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveRounded />}
          sx={{
            minHeight: 44,
            px: 2.5,
            color: "#122F4D",
            backgroundColor: "#F2D792",
            boxShadow: "none",
            borderRadius: "12px",
            fontWeight: 900,
            "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
          }}
        >
          {labels.saveButton}
        </Button>
      </Stack>
    </Stack>
  );
}
