import {
  ArrowBackRounded,
  CheckCircleRounded,
  EditNoteRounded,
  WarningAmberRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import {
  addWeeks,
  formatWeekRange,
  startOfWeek,
} from "../structuredPreparation.logic";

const PreparationHeaderAndWeek = ({
  mode,
  teacherPortal,
  statusMeta,
  saving,
  hasSavedOnce,
  teacherPreparationComplete,
  preparationId,
  weekOf,
  currentWeek,
  onWeekChange,
  reviewNote,
  preparationStatus,
  canReview,
  reviewing,
  onApprove,
  onOpenRevision,
  onGoBack,
}) => (
  <>
    <Paper
      elevation={0}
      sx={{
        mb: 1.1,
        px: { xs: 1.2, md: 1.6 },
        py: 1.15,
        borderRadius: "18px",
        color: "#fff",
        background: "linear-gradient(115deg, #173f65 0%, #285f8d 100%)",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        gap={1}
      >
        <Stack direction="row" alignItems="center" gap={1}>
          <IconButton
            onClick={onGoBack}
            sx={{ color: "#fff", border: "1px solid rgba(255,255,255,.2)" }}
          >
            <ArrowBackRounded />
          </IconButton>
          <Box>
            <Typography sx={{ fontSize: { xs: 17, md: 20 }, fontWeight: 900 }}>
              {mode === "create"
                ? "تحضير درس جديد"
                : mode === "view"
                  ? "عرض التحضير"
                  : "تعديل التحضير"}
            </Typography>
            <Typography sx={{ color: "rgba(255,255,255,.72)", fontSize: 10.5 }}>
              {teacherPortal
                ? "أكمل الخطوات المطلوبة ليظهر التحضير كتم التحضير"
                : "تحضير منظم خطوة بخطوة — يتم حفظ المسودة تلقائيًا كل 30 ثانية"}
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" alignItems="center" gap={0.7}>
          <Chip
            label={statusMeta.label}
            color={statusMeta.tone}
            size="small"
            sx={{ fontWeight: 900 }}
          />
          {saving && (
            <Chip
              label="جاري الحفظ..."
              size="small"
              sx={{ bgcolor: "rgba(255,255,255,.12)", color: "#fff" }}
            />
          )}
          {!saving && hasSavedOnce && (
            <Chip
              label={
                teacherPortal && teacherPreparationComplete
                  ? "تم حفظ التحضير"
                  : "تم حفظ المسودة"
              }
              size="small"
              icon={<CheckCircleRounded />}
              sx={{
                bgcolor: "rgba(255,255,255,.12)",
                color: "#fff",
                "& .MuiChip-icon": { color: "#fff" },
              }}
            />
          )}
        </Stack>
      </Stack>
    </Paper>

    {/*
      * اختيار الأسبوع متاح قبل الحفظ فقط.
      *
      * بعد إنشاء التحضير يصبح الأسبوع جزءًا من هويته: الجدول يبحث عنه به،
      * وتغييره بعد ذلك ينقل العمل من أسبوع إلى آخر بلا أثر ظاهر. أما قبل
      * الحفظ فلا شيء قد قُيِّد بعد.
      */}
    {mode === "create" && !preparationId && (
      <Paper
        elevation={0}
        sx={{
          mb: 1.1,
          p: 1.2,
          border: "1px solid rgba(36,74,112,.09)",
          borderRadius: "14px",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          gap={1.2}
        >
          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ fontWeight: 900, fontSize: 13 }}>
              أسبوع التحضير
            </Typography>
            <Typography
              sx={{ color: "text.secondary", fontSize: 11, mt: 0.2 }}
            >
              {formatWeekRange(weekOf)}
              {weekOf === currentWeek
                ? " — الأسبوع الحالي"
                : weekOf === addWeeks(currentWeek, 1)
                  ? " — الأسبوع القادم"
                  : ""}
            </Typography>
          </Box>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={
              weekOf === currentWeek
                ? "current"
                : weekOf === addWeeks(currentWeek, 1)
                  ? "next"
                  : "other"
            }
            onChange={(event, value) => {
              if (!value || value === "other") return;
              onWeekChange(
                value === "next" ? addWeeks(currentWeek, 1) : currentWeek
              );
            }}
          >
            <ToggleButton value="current" sx={{ fontWeight: 800 }}>
              الأسبوع الحالي
            </ToggleButton>
            <ToggleButton value="next" sx={{ fontWeight: 800 }}>
              الأسبوع القادم
            </ToggleButton>
          </ToggleButtonGroup>

          {/*
            * حقل التاريخ يقبل أي يوم، ويُردّ إلى سبت أسبوعه — فالمعلمة
            * تفكّر في «الأحد القادم» لا في تاريخ بداية الأسبوع.
            */}
          <TextField
            type="date"
            size="small"
            label="أو اختر يومًا"
            value={weekOf}
            onChange={(event) => {
              const picked = startOfWeek(event.target.value);
              if (picked) onWeekChange(picked);
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 165 }}
          />
        </Stack>
      </Paper>
    )}

    {!teacherPortal && reviewNote && preparationStatus === "needs_revision" && (
      <Alert
        severity="warning"
        icon={<WarningAmberRounded />}
        sx={{ mb: 1.1, borderRadius: "14px", fontWeight: 800 }}
      >
        <strong>ملاحظة المراجع:</strong> {reviewNote}
      </Alert>
    )}

    {canReview && (
      <Paper
        elevation={0}
        sx={{
          mb: 1.1,
          p: 1.1,
          border: "1px solid rgba(36,74,112,.09)",
          borderRadius: "16px",
          bgcolor: "var(--color-cream)",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography
              sx={{ fontWeight: 900, color: "var(--color-navy-deep)" }}
            >
              مراجعة التحضير
            </Typography>
            <Typography
              sx={{ mt: 0.2, color: "var(--color-muted)", fontSize: 10.5 }}
            >
              التحضير بانتظار قرار المراجع. يمكنك اعتماده أو إعادته للمعلم مع
              ملاحظة.
            </Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} gap={0.7}>
            <Button
              variant="contained"
              startIcon={<CheckCircleRounded />}
              disabled={reviewing}
              onClick={onApprove}
              sx={{
                fontWeight: 900,
                textTransform: "none",
                bgcolor: "#238f55",
              }}
            >
              اعتماد التحضير
            </Button>
            <Button
              variant="outlined"
              startIcon={<EditNoteRounded />}
              disabled={reviewing}
              onClick={onOpenRevision}
              sx={{
                fontWeight: 900,
                textTransform: "none",
                color: "var(--color-gold-dark)",
                borderColor: "rgba(211,164,79,.45)",
              }}
            >
              طلب تعديل
            </Button>
          </Stack>
        </Stack>
      </Paper>
    )}
  </>
);

export default PreparationHeaderAndWeek;
