import {
  CloseRounded,
  DeleteForeverRounded,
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

const DeleteSchoolRequestDialog = ({
  open,
  schoolName = "",
  loading = false,
  errorMessage = "",
  onClose,
  onConfirm,
}) => {
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    if (!open) return;
    setTypedName("");
  }, [open]);

  const expectedName = String(schoolName || "").trim();
  const isConfirmed = Boolean(expectedName) && typedName.trim() === expectedName;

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
          color: authColors.danger,
          borderBottom: `1px solid ${authColors.border}`,
          fontSize: "16px",
          fontWeight: 800,
        }}
      >
        حذف الطلب

        <IconButton onClick={onClose} disabled={loading} aria-label="إغلاق">
          <CloseRounded />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: 2.5, py: "20px !important" }}>
        <Stack spacing={1.8}>
          <Alert
            severity="error"
            icon={<WarningAmberRounded />}
            sx={{
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: 700,
              lineHeight: 1.75,
              "& .MuiAlert-icon": { ml: 1, mr: 0 },
            }}
          >
            سيتم حذف الطلب وحساب المالك نهائيًا، ولا يمكن التراجع عن ذلك.
          </Alert>

          {errorMessage ? (
            <Alert severity="error" sx={{ borderRadius: "12px", fontWeight: 700 }}>
              {errorMessage}
            </Alert>
          ) : null}

          <Box>
            <Typography
              sx={{
                mb: 0.8,
                color: authColors.text,
                fontSize: "12.5px",
                lineHeight: 1.7,
              }}
            >
              لتأكيد الحذف، اكتب اسم المدرسة:{" "}
              <Box
                component="strong"
                sx={{
                  color: authColors.navyDeep,
                  userSelect: "all",
                }}
              >
                {expectedName}
              </Box>
            </Typography>

            <TextField
              fullWidth
              autoFocus
              size="small"
              placeholder={expectedName}
              value={typedName}
              onChange={(event) => setTypedName(event.target.value)}
              disabled={loading}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "12px",
                  backgroundColor: authColors.cream,
                  fontSize: "13px",
                },
              }}
            />
          </Box>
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
          onClick={onConfirm}
          disabled={loading || !isConfirmed}
          startIcon={
            loading ? (
              <CircularProgress size={15} sx={{ color: "inherit" }} />
            ) : (
              <DeleteForeverRounded />
            )
          }
          sx={{
            minHeight: 40,
            px: 2.2,
            borderRadius: "10px",
            color: authColors.white,
            backgroundColor: authColors.danger,
            fontSize: "11px",
            fontWeight: 800,
            textTransform: "none",
            "& .MuiButton-startIcon": { ml: 0.65, mr: 0 },
            "&:hover": {
              backgroundColor: "#A93E3E",
            },
            "&.Mui-disabled": {
              color: "rgba(255,255,255,0.7)",
              backgroundColor: "rgba(201,79,79,0.4)",
            },
          }}
        >
          حذف الطلب
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteSchoolRequestDialog;
