import {
  CloseRounded,
  LockResetRounded,
  VisibilityOffRounded,
  VisibilityRounded,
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
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useEffect, useState } from "react";

import { authColors } from "@/pages/Auth/authColors";

const MIN_PASSWORD_LENGTH = 6;

const OwnerPasswordDialog = ({
  open,
  ownerName = "",
  loading = false,
  errorMessage = "",
  onClose,
  onSubmit,
}) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) {
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setFieldErrors({});
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setFieldErrors({});
  }, [open]);

  const handleConfirm = async () => {
    const nextErrors = {};

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      nextErrors.newPassword = "كلمة المرور يجب ألا تقل عن 6 أحرف";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "تأكيد كلمة المرور مطلوب";
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "كلمتا المرور غير متطابقتين";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const passwordToSend = newPassword;
    const ok = await onSubmit?.(passwordToSend);
    if (ok) {
      setNewPassword("");
      setConfirmPassword("");
    }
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
          تعيين كلمة مرور المالك
          {ownerName ? (
            <Typography
              sx={{ mt: 0.25, color: authColors.muted, fontSize: "11px", fontWeight: 600 }}
            >
              {ownerName}
            </Typography>
          ) : null}
        </Box>

        <IconButton onClick={onClose} disabled={loading} aria-label="إغلاق">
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

          <TextField
            fullWidth
            required
            autoFocus
            size="small"
            type={showNewPassword ? "text" : "password"}
            label="كلمة المرور الجديدة"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              if (fieldErrors.newPassword) {
                setFieldErrors((prev) => ({ ...prev, newPassword: "" }));
              }
            }}
            disabled={loading}
            error={Boolean(fieldErrors.newPassword)}
            helperText={fieldErrors.newPassword || "6 أحرف على الأقل"}
            inputProps={{ autoComplete: "new-password" }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    size="small"
                    edge="end"
                    aria-label="إظهار أو إخفاء كلمة المرور"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                  >
                    {showNewPassword ? (
                      <VisibilityOffRounded fontSize="small" />
                    ) : (
                      <VisibilityRounded fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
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
            required
            size="small"
            type={showConfirmPassword ? "text" : "password"}
            label="تأكيد كلمة المرور"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }
            }}
            disabled={loading}
            error={Boolean(fieldErrors.confirmPassword)}
            helperText={fieldErrors.confirmPassword}
            inputProps={{ autoComplete: "new-password" }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    size="small"
                    edge="end"
                    aria-label="إظهار أو إخفاء تأكيد كلمة المرور"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? (
                      <VisibilityOffRounded fontSize="small" />
                    ) : (
                      <VisibilityRounded fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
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
              <LockResetRounded />
            )
          }
          sx={{
            minHeight: 40,
            px: 2.2,
            borderRadius: "10px",
            color: authColors.white,
            backgroundColor: authColors.navy,
            fontSize: "11px",
            fontWeight: 800,
            textTransform: "none",
            "& .MuiButton-startIcon": { ml: 0.65, mr: 0 },
            "&:hover": {
              backgroundColor: authColors.navyDark,
            },
          }}
        >
          حفظ
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default OwnerPasswordDialog;
