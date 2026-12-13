import {
  CheckCircleRounded,
  DeleteOutlineRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  Grid,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import Container from "@/components/Container/Container";
import { isOtherChoice } from "../structuredPreparation.logic";

export const StudentBadge = () => (
  <Chip
    size="small"
    label="تظهر في حساب الطالب"
    sx={{
      height: 22,
      bgcolor: "rgba(36,74,112,.07)",
      color: "var(--color-muted)",
      fontSize: 9,
      fontWeight: 800,
    }}
  />
);

export const FieldLabel = ({
  children,
  studentVisible = false,
  required = false,
}) => (
  <Stack
    direction="row"
    alignItems="center"
    gap={0.7}
    flexWrap="wrap"
    mb={0.65}
  >
    <Typography
      sx={{ color: "var(--color-navy-deep)", fontWeight: 900, fontSize: 12.5 }}
    >
      {children}
      {required ? " *" : ""}
    </Typography>
    {studentVisible && <StudentBadge />}
  </Stack>
);

export const PreparationPageWrapper = ({ teacherPortal, children }) =>
  teacherPortal ? (
    <Box
      sx={{
        minHeight: "100dvh",
        bgcolor: "#fff",
        px: { xs: 1, md: 1.5 },
        py: 1.2,
      }}
    >
      <Box sx={{ maxWidth: 1380, mx: "auto" }}>{children}</Box>
    </Box>
  ) : (
    <Container>{children}</Container>
  );

export const SectionCard = ({ title, subtitle, icon, children, id }) => (
  <Paper
    id={id}
    elevation={0}
    sx={{
      p: { xs: 1.25, md: 1.65 },
      border: "1px solid rgba(36,74,112,.10)",
      borderRadius: "20px",
      bgcolor: "#fff",
      boxShadow: "0 12px 30px rgba(18,47,77,.05)",
      scrollMarginTop: 145,
      overflow: "hidden",
    }}
  >
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "flex-start", sm: "center" }}
      justifyContent="space-between"
      gap={0.8}
      mb={1.35}
      sx={{ pb: 1, borderBottom: "1px solid rgba(36,74,112,.07)" }}
    >
      <Stack direction="row" alignItems="center" gap={1}>
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: "13px",
            bgcolor: "linear-gradient(135deg, var(--color-gold-soft), #fff)",
            background: "linear-gradient(135deg, var(--color-gold-soft), #fff)",
            border: "1px solid rgba(200,146,36,.16)",
            color: "var(--color-gold-dark)",
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontWeight: 900,
              fontSize: 15.5,
            }}
          >
            {title}
          </Typography>
          {subtitle ? (
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: 10.5,
                mt: 0.18,
                lineHeight: 1.7,
              }}
            >
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Stack>
    </Stack>
    {children}
  </Paper>
);

export const WizardSteps = ({ step, onStep, stepTwoEnabled }) => (
  <Paper
    elevation={0}
    sx={{
      position: "sticky",
      top: 8,
      zIndex: 20,
      p: 1,
      border: "1px solid rgba(36,74,112,.1)",
      borderRadius: "16px",
      bgcolor: "rgba(255,255,255,.95)",
      backdropFilter: "blur(12px)",
      boxShadow: "0 8px 24px rgba(18,47,77,.08)",
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="center"
      spacing={0}
    >
      {[1, 2].map((number, index) => {
        const active = step === number;
        const enabled = number === 1 || stepTwoEnabled;
        return (
          <Stack
            key={number}
            direction="row"
            alignItems="center"
            sx={{ flex: index === 0 ? 1 : "unset", minWidth: 0 }}
          >
            <Button
              type="button"
              disabled={!enabled}
              onClick={() => onStep(number)}
              sx={{
                minWidth: 0,
                px: 0.8,
                color: active
                  ? "var(--color-navy-deep)"
                  : "var(--color-muted)",
                textTransform: "none",
              }}
            >
              <Stack alignItems="center" gap={0.3}>
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: active
                      ? "var(--color-navy)"
                      : enabled
                        ? "var(--color-gold-soft)"
                        : "#f0f1f3",
                    color: active
                      ? "#fff"
                      : enabled
                        ? "var(--color-gold-dark)"
                        : "#aaa",
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  {number}
                </Box>
                <Typography
                  sx={{ fontSize: 10.5, fontWeight: 900, whiteSpace: "nowrap" }}
                >
                  {number === 1 ? "المعلومات الأساسية" : "إعداد الدرس"}
                </Typography>
              </Stack>
            </Button>
            {index === 0 && (
              <Box
                sx={{
                  flex: 1,
                  height: 3,
                  mx: { xs: 0.4, sm: 1 },
                  borderRadius: 99,
                  bgcolor: stepTwoEnabled
                    ? "var(--color-gold)"
                    : "rgba(36,74,112,.12)",
                }}
              />
            )}
          </Stack>
        );
      })}
    </Stack>
  </Paper>
);

export const PreparationProgress = ({ form, step, assignmentTotal = 0 }) => {
  const objectivesCount = (form.objectives || []).filter((item) =>
    String(item || "").trim()
  ).length;
  const digitalCount = (form.digitalContentIds || []).length;
  const checks = [
    { label: "الدرس", done: Boolean(form.lessonId) },
    { label: "الأهداف", done: objectivesCount > 0 },
    { label: "المحتوى الرقمي", done: digitalCount > 0 },
    { label: "تكليف واحد على الأقل", done: assignmentTotal > 0 },
  ];
  const completed = checks.filter((item) => item.done).length;
  const percent = Math.round((completed / checks.length) * 100);

  return (
    <Paper
      elevation={0}
      sx={{
        mt: 1,
        p: 1.05,
        borderRadius: "16px",
        border: "1px solid rgba(36,74,112,.09)",
        bgcolor: "#fbfcfe",
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        alignItems={{ xs: "stretch", md: "center" }}
        justifyContent="space-between"
        gap={1}
      >
        <Box sx={{ minWidth: 180 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={1}
            mb={0.45}
          >
            <Typography
              sx={{
                color: "var(--color-navy-deep)",
                fontSize: 11.5,
                fontWeight: 900,
              }}
            >
              جاهزية التحضير للإرسال
            </Typography>
            <Typography
              sx={{
                color: percent === 100 ? "#18865d" : "var(--color-gold-dark)",
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              {percent}%
            </Typography>
          </Stack>
          <Box
            sx={{
              height: 6,
              borderRadius: 99,
              bgcolor: "rgba(36,74,112,.09)",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${percent}%`,
                height: "100%",
                borderRadius: 99,
                bgcolor: percent === 100 ? "#18865d" : "var(--color-gold)",
              }}
            />
          </Box>
        </Box>
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={0.55}
          justifyContent={{ xs: "flex-start", md: "flex-end" }}
        >
          {checks.map((item) => (
            <Chip
              key={item.label}
              size="small"
              icon={item.done ? <CheckCircleRounded /> : undefined}
              label={item.label}
              sx={{
                height: 27,
                fontSize: 9.5,
                fontWeight: 900,
                bgcolor: item.done ? "#eaf7f1" : "#fff7e5",
                color: item.done ? "#18865d" : "#9a6815",
                border: `1px solid ${
                  item.done ? "rgba(24,134,93,.16)" : "rgba(200,146,36,.18)"
                }`,
                "& .MuiChip-icon": { color: "inherit" },
              }}
            />
          ))}
        </Stack>
      </Stack>
      <Typography sx={{ mt: 0.55, color: "var(--color-muted)", fontSize: 9.5 }}>
        {step === 1
          ? "أكمل بيانات الدرس ثم انتقل إلى إعداد الدرس. الحفظ التلقائي يعمل أثناء الكتابة."
          : percent === 100
            ? "التحضير مستوفٍ المتطلبات الأساسية."
            : "أكمل العناصر الناقصة ليكتمل التحضير."}
      </Typography>
    </Paper>
  );
};

export const ChoiceChecklist = ({
  options,
  values,
  onChange,
  disabled,
  otherValue,
  onOtherChange,
}) => {
  const selected = new Set(values);
  const hasOther = options.some(
    (option) => isOtherChoice(option) && selected.has(option.value)
  );

  return (
    <Stack spacing={0.45}>
      <Grid container spacing={0.4}>
        {options.map((option) => (
          <Grid item xs={12} sm={6} key={option.id}>
            <FormControlLabel
              disabled={disabled}
              control={
                <Checkbox
                  size="small"
                  checked={selected.has(option.value)}
                  onChange={(event) => {
                    const next = new Set(values);
                    if (event.target.checked) next.add(option.value);
                    else next.delete(option.value);
                    onChange(Array.from(next));
                  }}
                />
              }
              label={option.label}
              sx={{
                m: 0,
                width: "100%",
                minHeight: 40,
                px: 0.7,
                borderRadius: "11px",
                border: selected.has(option.value)
                  ? "1px solid rgba(24,134,93,.24)"
                  : "1px solid rgba(36,74,112,.08)",
                bgcolor: selected.has(option.value) ? "#f1faf6" : "#fbfcfe",
                transition: "all .18s ease",
                "&:hover": { bgcolor: disabled ? undefined : "#f7fafc" },
                "& .MuiFormControlLabel-label": {
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: "var(--color-navy-deep)",
                },
              }}
            />
          </Grid>
        ))}
      </Grid>
      {hasOther && (
        <TextField
          fullWidth
          size="small"
          disabled={disabled}
          value={otherValue}
          onChange={(event) => onOtherChange(event.target.value)}
          placeholder="اكتب الخيار الآخر"
          inputProps={{ maxLength: 300 }}
        />
      )}
    </Stack>
  );
};

export const AssignmentCard = ({
  item,
  group,
  onRemove,
  onEdit,
  onAnswers,
  readOnly,
}) => (
  <Paper
    variant="outlined"
    sx={{
      p: 1.05,
      borderRadius: "14px",
      borderColor: "rgba(36,74,112,.10)",
      bgcolor: "#fff",
      boxShadow: "0 5px 16px rgba(18,47,77,.035)",
    }}
  >
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "stretch", sm: "center" }}
      justifyContent="space-between"
      gap={1}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            color: "var(--color-navy-deep)",
            fontWeight: 900,
            fontSize: 11.5,
          }}
        >
          {group.singular} — {item.title || "بدون عنوان"}
        </Typography>
        {(item.startDate || item.endDate) && (
          <Typography
            sx={{ color: "var(--color-muted)", fontSize: 9.5, mt: 0.3 }}
          >
            {item.startDate ? `البداية: ${item.startDate}` : ""}
            {item.startDate && item.endDate ? "   " : ""}
            {item.endDate ? `النهاية: ${item.endDate}` : ""}
          </Typography>
        )}
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        gap={0.35}
        justifyContent="flex-end"
      >
        {onAnswers && (
          <Button
            size="small"
            onClick={onAnswers}
            sx={{
              minWidth: 0,
              px: 0.8,
              fontSize: 9.5,
              fontWeight: 900,
              textTransform: "none",
            }}
          >
            الإجابات
          </Button>
        )}
        {onEdit && !readOnly && (
          <Button
            size="small"
            onClick={onEdit}
            sx={{
              minWidth: 0,
              px: 0.8,
              fontSize: 9.5,
              fontWeight: 900,
              textTransform: "none",
            }}
          >
            تعديل
          </Button>
        )}
        {!readOnly && (
          <Tooltip title="إزالة من التحضير">
            <IconButton
              size="small"
              onClick={onRemove}
              sx={{ color: "var(--color-danger)" }}
            >
              <DeleteOutlineRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Stack>
  </Paper>
);
