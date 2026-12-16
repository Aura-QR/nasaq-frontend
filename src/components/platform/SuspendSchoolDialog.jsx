import {
  CloseRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import {
  Alert,
  Box,
  Button,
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

import { useEffect, useState } from "react";

import { authColors } from "@/pages/Auth/authColors";

const SuspendSchoolDialog = ({
  open,
  schoolName = "",
  loading = false,
  errorMessage = "",
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!open) return;
    setReason("");
    setValidationError("");
  }, [open]);

  const handleSubmit = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setValidationError("يرجى كتابة سبب الإيقاف");
      return;
    }

    onConfirm?.({ reason: trimmed });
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
          إيقاف المدرسة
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
          <Alert
            severity="warning"
            icon={<WarningAmberRounded />}
            sx={{
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: 700,
              lineHeight: 1.7,
              "& .MuiAlert-icon": { ml: 1, mr: 0 },
            }}
          >
            سيتم إيقاف دخول جميع مستخدمي المدرسة فورًا، ولن تُحذف أي بيانات.
          </Alert>

          {errorMessage ? (
            <Alert severity="error" sx={{ borderRadius: "12px", fontWeight: 700 }}>
              {errorMessage}
            </Alert>
          ) : null}

          <TextField
            fullWidth
            required
            autoFocus
            multiline
            rows={3}
            label="سبب الإيقاف"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (validationError) setValidationError("");
            }}
            disabled={loading}
            error={Boolean(validationError)}
            helperText={validationError}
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
          onClick={handleSubmit}
          disabled={loading}
          sx={{
            minHeight: 40,
            px: 2.2,
            borderRadius: "10px",
            color: authColors.white,
            backgroundColor: authColors.danger,
            fontSize: "11px",
            fontWeight: 800,
            textTransform: "none",
            "&:hover": {
              backgroundColor: "#A93E3E",
            },
          }}
        >
          {loading ? (
            <CircularProgress size={16} sx={{ color: "inherit" }} />
          ) : (
            "إيقاف المدرسة"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SuspendSchoolDialog;
