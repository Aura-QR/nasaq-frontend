import { AutoAwesomeRounded } from "@mui/icons-material";
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import FeasibilityPanel from "../FeasibilityPanel";
import GenerateTimetablePanel from "../GenerateTimetablePanel";
import {
  getAcademicYear,
  getAcademicYearLabel,
  getEntityName,
  getId,
} from "../lecturesList.logic";

export const AutomationToolsDialog = ({
  open,
  scope,
  termId,
  termLabel,
  classId,
  classLabel,
  onClose,
  onNavigateToCurriculum,
  onCommitted,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    fullWidth
    maxWidth="lg"
    PaperProps={{ sx: { borderRadius: "18px", overflow: "hidden" } }}
  >
    <DialogTitle
      sx={{ pb: 1, borderBottom: "1px solid rgba(36,74,112,0.07)" }}
    >
      <Typography
        sx={{
          color: "var(--color-navy-deep)",
          fontSize: "16px",
          fontWeight: 900,
        }}
      >
        {scope === "all" ? "إنشاء جداول كل الفصول" : "إنشاء جدول الفصل تلقائيًا"}
      </Typography>

      <Typography
        sx={{ mt: 0.25, color: "var(--color-muted)", fontSize: "8.5px" }}
      >
        {scope === "all"
          ? "سيتم تطبيق المعاينة على كل الفصول النشطة في الترم الحالي قبل الاعتماد النهائي."
          : "افحص جاهزية الفصل الحالي، ثم استخدم المعاينة قبل اعتماد التوزيع النهائي."}
      </Typography>
    </DialogTitle>

    <DialogContent
      sx={{ p: { xs: 1.2, md: 1.6 }, backgroundColor: "#F8FAFC" }}
    >
      <Stack spacing={1.1}>
        <Alert severity="info" sx={{ borderRadius: "12px", fontSize: "9px" }}>
          {scope === "all"
            ? "سيتم العمل على كل الفصول النشطة في هذا الترم. ابدأ بالمعاينة، وراجع النتيجة، ثم اعتمدها."
            : "سيتم العمل على الفصل المحدد فقط. ابدأ بالمعاينة، وراجع النتيجة، ثم اعتمدها."}
        </Alert>

        <FeasibilityPanel
          key={`feasibility-${scope}-${open ? "open" : "closed"}`}
          termId={termId}
          termLabel={termLabel}
          classId={classId}
          classLabel={classLabel}
          initialScope={scope}
          onNavigateToCurriculum={onNavigateToCurriculum}
        />

        <GenerateTimetablePanel
          key={`generate-${scope}-${open ? "open" : "closed"}`}
          termId={termId}
          termLabel={termLabel}
          classId={classId}
          classLabel={classLabel}
          initialScope={scope}
          onCommitted={onCommitted}
        />
      </Stack>
    </DialogContent>

    <DialogActions sx={{ px: 2, py: 1.2 }}>
      <Button
        type="button"
        onClick={onClose}
        sx={{
          borderRadius: "10px",
          color: "var(--color-navy)",
          fontWeight: 900,
          textTransform: "none",
        }}
      >
        إغلاق
      </Button>
    </DialogActions>
  </Dialog>
);

export const CopyScheduleDialog = ({
  open,
  copyLoading,
  copyYears,
  copyYearsLoading,
  copySourceYearId,
  copySourceTermId,
  copySourceTerms,
  copySourceTermsLoading,
  copyTargetTermId,
  copyResult,
  copySummary,
  selectedClass,
  selectedClassAcademicYearId,
  termOptions,
  onClose,
  onSourceYearChange,
  onSourceTermChange,
  onTargetTermChange,
  onExecuteCopy,
}) => (
  <Dialog
    open={open}
    onClose={() => {
      if (!copyLoading) {
        onClose();
      }
    }}
    fullWidth
    maxWidth="sm"
    PaperProps={{ sx: { borderRadius: "18px" } }}
  >
    <DialogTitle sx={{ color: "var(--color-navy-deep)", fontWeight: 900 }}>
      نسخ الجدول الدراسي
    </DialogTitle>

    <DialogContent>
      <Stack spacing={1.2} sx={{ pt: 0.5 }}>
        <Alert severity="info" sx={{ borderRadius: "12px", fontSize: "11px" }}>
          سيتم نسخ جدول ترم كامل إلى الترم الهدف في السنة الدراسية المرتبطة
          بالفصل المحدد. الحالات التي تحتاج مراجعة ستظهر بعد التنفيذ.
        </Alert>

        <Paper
          elevation={0}
          sx={{
            p: 1.2,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "12px",
            backgroundColor: "rgba(36,74,112,0.025)",
          }}
        >
          <Typography
            sx={{ color: "var(--color-muted)", fontSize: "9px", fontWeight: 800 }}
          >
            السنة الهدف
          </Typography>

          <Typography
            sx={{
              mt: 0.2,
              color: "var(--color-navy-deep)",
              fontSize: "12px",
              fontWeight: 900,
            }}
          >
            {getAcademicYearLabel(
              copyYears.find(
                (item) => getId(item) === selectedClassAcademicYearId
              )
            ) ||
              getEntityName(getAcademicYear(selectedClass)) ||
              "السنة الدراسية الحالية للفصل"}
          </Typography>
        </Paper>

        <TextField
          select
          size="small"
          label="السنة المصدر"
          value={copySourceYearId}
          disabled={copyYearsLoading || copyLoading}
          onChange={(event) => onSourceYearChange(event.target.value)}
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "11px" } }}
        >
          {copyYears.map((year) => (
            <MenuItem key={getId(year)} value={getId(year)}>
              {getAcademicYearLabel(year)}
              {year?.status === "active" ? " - الحالية" : ""}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="الترم المصدر"
          value={copySourceTermId}
          disabled={!copySourceYearId || copySourceTermsLoading || copyLoading}
          onChange={(event) => onSourceTermChange(event.target.value)}
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "11px" } }}
        >
          {copySourceTerms.map((option) => (
            <MenuItem
              key={option.value}
              value={option.value}
              disabled={
                copySourceYearId === selectedClassAcademicYearId &&
                option.value === copyTargetTermId
              }
            >
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="الترم الهدف"
          value={copyTargetTermId}
          disabled={!termOptions.length || copyLoading}
          onChange={(event) => onTargetTermChange(event.target.value)}
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "11px" } }}
        >
          {termOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        {copySourceYearId === selectedClassAcademicYearId &&
          copySourceTermId &&
          copySourceTermId === copyTargetTermId && (
            <Alert
              severity="warning"
              sx={{ borderRadius: "12px", fontSize: "10px" }}
            >
              اختر ترمين مختلفين للنسخ داخل نفس السنة الدراسية.
            </Alert>
          )}

        {copyResult && (
          <Paper
            elevation={0}
            sx={{
              p: 1.2,
              border: "1px solid rgba(36,74,112,0.08)",
              borderRadius: "12px",
              backgroundColor: "rgba(255,255,255,0.82)",
            }}
          >
            <Typography
              sx={{
                mb: 0.8,
                color: "var(--color-navy-deep)",
                fontSize: "11px",
                fontWeight: 900,
              }}
            >
              نتيجة النسخ
            </Typography>

            <Stack direction="row" useFlexGap flexWrap="wrap" gap={0.6}>
              <Chip
                size="small"
                label={`تم الإنشاء: ${copySummary.created}`}
                sx={{
                  color: "#2F7D59",
                  backgroundColor: "#EAF8F1",
                  fontWeight: 800,
                }}
              />
              <Chip
                size="small"
                label={`مادة غير متاحة: ${copySummary.unresolved}`}
                sx={{
                  color: "#B36B27",
                  backgroundColor: "#FFF5E8",
                  fontWeight: 800,
                }}
              />
              <Chip
                size="small"
                label={`تحتاج معلم: ${copySummary.needsTeacher}`}
                sx={{
                  color: "#6D59B0",
                  backgroundColor: "#F3EFFF",
                  fontWeight: 800,
                }}
              />
              <Chip
                size="small"
                label={`تعارض معلم: ${copySummary.teacherConflict}`}
                sx={{
                  color: "#B74F49",
                  backgroundColor: "#FFF0EF",
                  fontWeight: 800,
                }}
              />
            </Stack>

            {(copySummary.needsTeacher > 0 ||
              copySummary.teacherConflict > 0 ||
              copySummary.unresolved > 0) && (
              <Typography
                sx={{
                  mt: 0.8,
                  color: "var(--color-muted)",
                  fontSize: "9px",
                  lineHeight: 1.7,
                }}
              >
                راجع الحصص التي لم تُحل تلقائيًا بعد النسخ؛ تعارض المعلم قد ينشئ
                الحصة بدون معلم لتعديلها يدويًا.
              </Typography>
            )}
          </Paper>
        )}
      </Stack>
    </DialogContent>

    <DialogActions sx={{ px: 3, pb: 2.2, gap: 0.8 }}>
      <Button
        type="button"
        disabled={copyLoading}
        onClick={onClose}
        sx={{ borderRadius: "10px", fontWeight: 800, textTransform: "none" }}
      >
        إغلاق
      </Button>

      <Button
        type="button"
        variant="contained"
        disabled={
          copyLoading ||
          copyYearsLoading ||
          copySourceTermsLoading ||
          !copySourceYearId ||
          !copySourceTermId ||
          !copyTargetTermId ||
          copySourceTermId === copyTargetTermId
        }
        startIcon={
          copyLoading ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            <AutoAwesomeRounded />
          )
        }
        onClick={onExecuteCopy}
        sx={{
          borderRadius: "10px",
          color: "var(--color-white)",
          background:
            "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
          boxShadow: "none",
          fontWeight: 900,
          textTransform: "none",
          "&:hover": { boxShadow: "none" },
          "& .MuiButton-startIcon": { marginLeft: "6px", marginRight: 0 },
        }}
      >
        تنفيذ النسخ
      </Button>
    </DialogActions>
  </Dialog>
);
