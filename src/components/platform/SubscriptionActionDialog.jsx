import {
  CloseRounded,
  EventAvailableRounded,
} from "@mui/icons-material";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useEffect, useMemo, useState } from "react";

import { authColors } from "@/pages/Auth/authColors";
import {
  END_DATE_QUICK_PRESETS,
  calculateQuickEndDate,
  formatGregorianDate,
  toRiyadhYmd,
} from "@/utils/platform/subscriptionStatus";

const SubscriptionActionDialog = ({
  open,
  mode = "approve",
  schoolName = "",
  currentPlan = "",
  currentEndsAt = null,
  loading = false,
  errorMessage = "",
  onClose,
  onSubmit,
}) => {
  const isRenewal = mode === "renew";

  const [type, setType] = useState("paid");
  const [plan, setPlan] = useState("pro");
  const [planTouched, setPlanTouched] = useState(false);
  const [endsAt, setEndsAt] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const paidDefaultPlan = useMemo(() => {
    const trimmed = String(currentPlan || "").trim();
    return trimmed && trimmed.toLowerCase() !== "trial" ? trimmed : "pro";
  }, [currentPlan]);

  const todayYmd = useMemo(() => toRiyadhYmd(new Date()), []);

  const futureBaseEndsAt = useMemo(() => {
    if (!isRenewal || !currentEndsAt) return "";
    const currentYmd = toRiyadhYmd(currentEndsAt);
    return currentYmd && currentYmd > todayYmd ? currentYmd : "";
  }, [isRenewal, currentEndsAt, todayYmd]);

  useEffect(() => {
    if (!open) return;

    setType("paid");
    setPlan(paidDefaultPlan);
    setPlanTouched(false);
    setEndsAt("");
    setAmount("");
    setNote("");
    setFieldErrors({});
  }, [open, paidDefaultPlan, mode]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (!planTouched) {
      setPlan(nextType === "trial" ? "trial" : paidDefaultPlan);
    }
  };

  const handleQuickPreset = (preset) => {
    const computed = calculateQuickEndDate({
      preset,
      currentEndsAt,
      isRenewal,
    });

    if (computed) {
      setEndsAt(computed);
      setFieldErrors((prev) => ({ ...prev, endsAt: "" }));
    }
  };

  const handleConfirm = () => {
    const nextErrors = {};

    if (!endsAt) {
      nextErrors.endsAt = "تاريخ انتهاء الاشتراك مطلوب";
    } else if (endsAt < todayYmd) {
      nextErrors.endsAt = "يجب أن يكون تاريخ الانتهاء اليوم أو لاحقًا";
    }

    if (amount !== "" && amount !== null) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        nextErrors.amount = "أدخل مبلغًا صحيحًا";
      }
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const defaultPlan = type === "trial" ? "trial" : "pro";
    const payload = {
      type,
      plan: plan.trim() || defaultPlan,
      endsAt,
    };

    if (amount !== "" && amount !== null) {
      payload.amount = Number(amount);
    }

    if (note.trim()) {
      payload.note = note.trim();
    }

    onSubmit?.(payload);
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: "18px",
          overflow: "hidden",
          fontFamily: "Tajawal, Arial, sans-serif",
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 2.5,
          py: 1.8,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          color: authColors.navyDeep,
          borderBottom: `1px solid ${authColors.border}`,
          fontSize: "16px",
          fontWeight: 800,
        }}
      >
        <Box>
          {isRenewal ? "تجديد الاشتراك" : "قبول وتفعيل"}
          {schoolName ? (
            <Typography
              sx={{
                mt: 0.25,
                color: authColors.muted,
                fontSize: "11px",
                fontWeight: 600,
              }}
            >
              {schoolName}
            </Typography>
          ) : null}
        </Box>

        <IconButton
          onClick={onClose}
          disabled={loading}
          aria-label="إغلاق"
          sx={{ color: authColors.muted }}
        >
          <CloseRounded />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: 2.5, py: "20px !important" }}>
        <Stack spacing={2}>
          {errorMessage ? (
            <Alert severity="error" sx={{ borderRadius: "12px", fontWeight: 700 }}>
              {errorMessage}
            </Alert>
          ) : null}

          <Box>
            <Typography
              sx={{
                mb: 0.6,
                color: authColors.navyDeep,
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              نوع الاشتراك
            </Typography>

            <RadioGroup
              row
              value={type}
              onChange={(event) => handleTypeChange(event.target.value)}
              sx={{ gap: 1.5 }}
            >
              <FormControlLabel
                value="paid"
                control={<Radio size="small" />}
                label="اشتراك مدفوع"
                disabled={loading}
              />
              <FormControlLabel
                value="trial"
                control={<Radio size="small" />}
                label="فترة تجريبية"
                disabled={loading}
              />
            </RadioGroup>
          </Box>

          <TextField
            fullWidth
            size="small"
            label="الباقة"
            value={plan}
            onChange={(event) => {
              const nextValue = event.target.value;
              setPlan(nextValue);
              setPlanTouched(Boolean(nextValue.trim()));
            }}
            disabled={loading}
            placeholder={type === "trial" ? "trial" : "pro"}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "13px",
              },
            }}
          />

          <Box>
            <TextField
              fullWidth
              required
              size="small"
              type="date"
              label="تاريخ انتهاء الاشتراك"
              value={endsAt}
              onChange={(event) => {
                setEndsAt(event.target.value);
                if (fieldErrors.endsAt) {
                  setFieldErrors((prev) => ({ ...prev, endsAt: "" }));
                }
              }}
              disabled={loading}
              error={Boolean(fieldErrors.endsAt)}
              helperText={
                fieldErrors.endsAt ||
                (futureBaseEndsAt
                  ? `الاختصارات السريعة تبدأ الحساب من تاريخ الانتهاء الحالي (${formatGregorianDate(futureBaseEndsAt)})`
                  : "اختر التاريخ أو استخدم أحد الأزرار السريعة أدناه")
              }
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: todayYmd }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "12px",
                  backgroundColor: authColors.cream,
                  fontSize: "13px",
                },
              }}
            />

            <Stack
              direction="row"
              spacing={0.75}
              sx={{ mt: 1, flexWrap: "wrap", rowGap: 0.75 }}
            >
              {END_DATE_QUICK_PRESETS.map((preset) => (
                <Chip
                  key={preset.key}
                  label={preset.label}
                  size="small"
                  clickable
                  disabled={loading}
                  onClick={() => handleQuickPreset(preset)}
                  sx={{
                    borderRadius: "10px",
                    fontWeight: 700,
                    fontSize: "11px",
                    color: authColors.navy,
                    backgroundColor: "rgba(36,74,112,0.07)",
                    border: "1px solid rgba(36,74,112,0.12)",
                    "&:hover": {
                      backgroundColor: authColors.goldSoft,
                      color: authColors.navyDeep,
                    },
                  }}
                />
              ))}
            </Stack>
          </Box>

          <TextField
            fullWidth
            size="small"
            type="number"
            label="المبلغ المدفوع (ريال)"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              if (fieldErrors.amount) {
                setFieldErrors((prev) => ({ ...prev, amount: "" }));
              }
            }}
            disabled={loading}
            error={Boolean(fieldErrors.amount)}
            helperText={fieldErrors.amount || "اختياري"}
            inputProps={{ min: 0, step: "any" }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "13px",
              },
            }}
          />

          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            label="ملاحظة"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={loading}
            placeholder="ملاحظة اختيارية تُحفظ في سجل الاشتراك"
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "13px",
              },
            }}
          />
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: 2.5,
          py: 1.6,
          gap: 0.8,
          borderTop: `1px solid ${authColors.border}`,
        }}
      >
        <Button
          type="button"
          onClick={onClose}
          disabled={loading}
          sx={{
            minHeight: 40,
            px: 1.8,
            borderRadius: "10px",
            color: authColors.muted,
            backgroundColor: "rgba(126,135,145,0.08)",
            fontSize: "11px",
            fontWeight: 800,
            textTransform: "none",
          }}
        >
          إلغاء
        </Button>

        <Button
          type="button"
          onClick={handleConfirm}
          disabled={loading}
          startIcon={
            loading ? (
              <CircularProgress size={15} sx={{ color: "inherit" }} />
            ) : (
              <EventAvailableRounded />
            )
          }
          sx={{
            minHeight: 40,
            px: 2.2,
            borderRadius: "10px",
            color: authColors.white,
            backgroundColor: "#29734A",
            fontSize: "11px",
            fontWeight: 800,
            textTransform: "none",
            "& .MuiButton-startIcon": {
              ml: 0.65,
              mr: 0,
            },
            "&:hover": {
              backgroundColor: "#1F5E3C",
            },
          }}
        >
          {isRenewal ? "حفظ التجديد" : "تفعيل المدرسة"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SubscriptionActionDialog;
