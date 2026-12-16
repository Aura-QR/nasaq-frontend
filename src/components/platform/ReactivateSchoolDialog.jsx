import {
  CheckCircleRounded,
  CloseRounded,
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
  IconButton,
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
  isEndDateInPast,
  toRiyadhYmd,
} from "@/utils/platform/subscriptionStatus";

const ReactivateSchoolDialog = ({
  open,
  schoolName = "",
  currentEndsAt = null,
  loading = false,
  errorMessage = "",
  forceAskEndDate = false,
  onClose,
  onConfirm,
}) => {
  const [endsAt, setEndsAt] = useState("");
  const [validationError, setValidationError] = useState("");

  const todayYmd = useMemo(() => toRiyadhYmd(new Date()), []);

  const needsEndDate = useMemo(
    () => forceAskEndDate || isEndDateInPast(currentEndsAt),
    [forceAskEndDate, currentEndsAt]
  );

  useEffect(() => {
    if (!open) return;
    setEndsAt("");
    setValidationError("");
  }, [open]);

  const handleQuickPreset = (preset) => {
    const computed = calculateQuickEndDate({
      preset,
      isRenewal: false,
    });
    if (computed) {
      setEndsAt(computed);
      setValidationError("");
    }
  };

  const handleSubmit = () => {
    if (needsEndDate) {
      if (!endsAt) {
        setValidationError("تاريخ انتهاء الاشتراك الجديد مطلوب لأن التاريخ السابق قد انتهى");
        return;
      }
      if (endsAt < todayYmd) {
        setValidationError("يجب أن يكون تاريخ الانتهاء اليوم أو لاحقًا");
        return;
      }
      onConfirm?.({ endsAt });
      return;
    }

    onConfirm?.({});
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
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
          إعادة تفعيل
          {schoolName ? (
            <Typography
              sx={{ mt: 0.25, color: authColors.muted, fontSize: "11px", fontWeight: 600 }}
            >
              {schoolName}
            </Typography>
          ) : null}
        </Box>

        <IconButton onClick={onClose} disabled={loading} aria-label="إغلاق">
          <CloseRounded />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: 2.5, py: "20px !important" }}>
        <Stack spacing={1.8}>
          {errorMessage ? (
            <Alert severity="error" sx={{ borderRadius: "12px", fontWeight: 700 }}>
              {errorMessage}
            </Alert>
          ) : null}

          {needsEndDate ? (
            <>
              <Typography
                sx={{ color: authColors.text, fontSize: "12.5px", lineHeight: 1.75 }}
              >
                انتهى تاريخ الاشتراك السابق ({formatGregorianDate(currentEndsAt)}). حدّد تاريخ انتهاء جديد لإعادة تفعيل المدرسة.
              </Typography>

              <TextField
                fullWidth
                required
                size="small"
                type="date"
                label="تاريخ انتهاء الاشتراك"
                value={endsAt}
                onChange={(event) => {
                  setEndsAt(event.target.value);
                  if (validationError) setValidationError("");
                }}
                disabled={loading}
                error={Boolean(validationError)}
                helperText={validationError}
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
                sx={{ flexWrap: "wrap", rowGap: 0.75 }}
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
                      },
                    }}
                  />
                ))}
              </Stack>
            </>
          ) : (
            <Typography
              sx={{ color: authColors.text, fontSize: "13px", lineHeight: 1.8 }}
            >
              سيتم إعادة تفعيل دخول مستخدمي المدرسة فورًا
              {currentEndsAt
                ? ` حتى ${formatGregorianDate(currentEndsAt)}.`
                : "."}
            </Typography>
          )}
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
          onClick={handleSubmit}
          disabled={loading}
          startIcon={
            loading ? (
              <CircularProgress size={15} sx={{ color: "inherit" }} />
            ) : (
              <CheckCircleRounded />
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
            "& .MuiButton-startIcon": { ml: 0.65, mr: 0 },
            "&:hover": {
              backgroundColor: "#1F5E3C",
            },
          }}
        >
          إعادة تفعيل
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ReactivateSchoolDialog;
