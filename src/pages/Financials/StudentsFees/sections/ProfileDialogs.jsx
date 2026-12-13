import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import Input from "@/components/Input/Input";
import { formatMoney } from "@/utils/financial/financialUtils";
import { idOf, numberOf } from "../studentFeesProfile.logic";

export const SwitchPlanDialog = ({
  open,
  planName,
  selectedPlanId,
  availableInstallmentPlans,
  selectedPlan,
  installmentPlansLoading,
  switchPlanLoading,
  onSelectPlanId,
  onClose,
  onConfirm,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    fullWidth
    maxWidth="sm"
    PaperProps={{
      sx: { borderRadius: "18px", bgcolor: "var(--color-cream)" },
    }}
  >
    <DialogTitle sx={{ fontWeight: 800, color: "var(--color-navy-deep)" }}>
      تغيير خطة التقسيط
    </DialogTitle>

    <DialogContent>
      <Typography
        sx={{ mb: 1.5, fontSize: "10.5px", color: "var(--color-muted)" }}
      >
        الخطة الحالية: {planName}. عند اختيار خطة مرتبطة بخصم، يقوم النظام
        بإعادة حساب الرسوم تلقائيًا.
      </Typography>

      <FormControl size="small" fullWidth>
        <InputLabel>الخطة الجديدة</InputLabel>
        <Select
          value={selectedPlanId}
          label="الخطة الجديدة"
          onChange={(event) => onSelectPlanId(event.target.value)}
          disabled={installmentPlansLoading || switchPlanLoading}
        >
          {availableInstallmentPlans.map((item) => {
            const linkedDiscount = item?.linkedDiscountId;
            const percentage =
              linkedDiscount && typeof linkedDiscount === "object"
                ? linkedDiscount?.percentage
                : null;

            return (
              <MenuItem key={idOf(item)} value={idOf(item)}>
                {item?.name || "خطة"}
                {` · ${numberOf(item?.numberOfInstallments)} قسط`}
                {percentage ? ` · خصم ${percentage}%` : ""}
              </MenuItem>
            );
          })}
        </Select>
      </FormControl>

      {selectedPlan?.linkedDiscountId &&
        typeof selectedPlan.linkedDiscountId === "object" && (
          <Typography
            sx={{ mt: 1, fontSize: "10px", color: "var(--color-muted)" }}
          >
            الخصم المرتبط: {selectedPlan.linkedDiscountId?.name || "خصم"}
            {selectedPlan.linkedDiscountId?.percentage
              ? ` (${selectedPlan.linkedDiscountId.percentage}%)`
              : ""}
          </Typography>
        )}
    </DialogContent>

    <DialogActions sx={{ p: 2, pt: 0 }}>
      <Button
        onClick={onClose}
        disabled={switchPlanLoading}
        sx={{ textTransform: "none" }}
      >
        إلغاء
      </Button>
      <Button
        variant="contained"
        onClick={onConfirm}
        disabled={!selectedPlanId || switchPlanLoading}
        sx={{ borderRadius: "10px", fontWeight: 800, textTransform: "none" }}
      >
        {switchPlanLoading ? "جاري التغيير..." : "تأكيد تغيير الخطة"}
      </Button>
    </DialogActions>
  </Dialog>
);

export const AdditionalFeePayDialog = ({
  open,
  onClose,
  item,
  loading,
  onSubmit,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    if (item) {
      reset({
        amount: item.remaining,
        paidAt: new Date().toISOString().slice(0, 10),
        notes: "",
      });
    }
  }, [item, reset]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: { borderRadius: "18px", bgcolor: "var(--color-cream)" },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, color: "var(--color-navy-deep)" }}>
        تسجيل سداد رسم إضافي
      </DialogTitle>
      <DialogContent>
        <Typography
          sx={{ mb: 1.5, fontSize: "10.5px", color: "var(--color-muted)" }}
        >
          {item
            ? `${item.name} — المستحق ${formatMoney(item.remaining)}`
            : ""}
        </Typography>

        <Box
          component="form"
          id="additional-fee-payment-form"
          onSubmit={handleSubmit(onSubmit)}
        >
          <Stack spacing={1.5}>
            <TextField
              fullWidth
              type="number"
              label="المبلغ"
              error={Boolean(errors.amount)}
              helperText={
                errors.amount?.message || "يجب سداد القيمة المستحقة كاملة"
              }
              inputProps={{
                min: item?.remaining || 0,
                max: item?.remaining || undefined,
                step: "any",
              }}
              {...register("amount", {
                required: "أدخل مبلغ السداد",
                valueAsNumber: true,
                validate: (value) =>
                  Math.abs(Number(value) - Number(item?.remaining || 0)) <
                    0.000001 ||
                  `المبلغ المطلوب هو ${formatMoney(item?.remaining || 0)}`,
              })}
            />
            <Input
              register={register}
              registerName="paidAt"
              error={errors.paidAt?.message}
              label="تاريخ الدفع"
              required
              type="date"
            />
            <Input
              register={register}
              registerName="notes"
              label="ملاحظات"
              multiline
              rows={3}
            />
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, pt: 0 }}>
        <Button onClick={onClose} disabled={loading}>
          إلغاء
        </Button>
        <Button
          type="submit"
          form="additional-fee-payment-form"
          variant="contained"
          disabled={loading}
          sx={{ borderRadius: "10px", fontWeight: 800 }}
        >
          {loading ? "جاري التسجيل..." : "تسجيل السداد"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const PayDialog = ({
  open,
  onClose,
  installment,
  loading,
  onSubmit,
  studentName,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm();

  const amount = watch("amount");
  const installmentAmount = numberOf(installment?.amount);
  const paidAmount = numberOf(installment?.paidAmount);
  const remaining = Math.max(installmentAmount - paidAmount, 0);

  useEffect(() => {
    if (!open || !installment) {
      return;
    }

    reset({
      amount: remaining || "",
      paidAt: new Date().toISOString().slice(0, 10),
      notes: "",
    });
  }, [open, installment, remaining, reset]);

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { borderRadius: "16px" } }}
    >
      <DialogTitle>تسجيل دفعة — {studentName}</DialogTitle>

      <DialogContent>
        <Typography
          sx={{ mb: 1.5, fontSize: "10px", color: "var(--color-muted)" }}
        >
          القسط {installment?.installmentNumber}
          {" · "}
          متبقي {formatMoney(remaining)}
        </Typography>

        <Grid container spacing={1.5}>
          <Grid item xs={12}>
            <Input
              register={register}
              registerName="amount"
              error={errors.amount?.message}
              label="المبلغ المدفوع"
              type="number"
              required
              valueAsNumber
            />

            <Typography
              sx={{ mt: 0.6, fontSize: "9.5px", color: "var(--color-muted)" }}
            >
              مدفوع بالفعل: {formatMoney(paidAmount)} من{" "}
              {formatMoney(installmentAmount)}
            </Typography>

            {Number(amount) > remaining && (
              <Typography
                sx={{
                  mt: 0.5,
                  fontSize: "9.5px",
                  color: "#d14343",
                  fontWeight: 700,
                }}
              >
                المبلغ أكبر من المتبقي.
              </Typography>
            )}
          </Grid>

          <Grid item xs={12}>
            <Input
              register={register}
              registerName="paidAt"
              error={errors.paidAt?.message}
              label="تاريخ الدفع"
              type="date"
              required
            />
          </Grid>

          <Grid item xs={12}>
            <Input
              register={register}
              registerName="notes"
              error={errors.notes?.message}
              label="ملاحظات (اختياري)"
              multiline
              rows={2}
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 2, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          إلغاء
        </Button>

        <Button
          variant="contained"
          onClick={handleSubmit(onSubmit)}
          disabled={
            loading ||
            !Number(amount) ||
            Number(amount) <= 0 ||
            Number(amount) > remaining
          }
        >
          تسجيل الدفعة
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const RefundDialog = ({
  open,
  onClose,
  installment,
  loading,
  onSubmit,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm();

  const amount = watch("amount");
  const reason = watch("reason");
  const paidAmount = numberOf(installment?.paidAmount);

  useEffect(() => {
    if (!open || !installment) {
      return;
    }

    reset({
      amount: paidAmount || "",
      reason: "",
      refundedAt: new Date().toISOString().slice(0, 10),
    });
  }, [open, installment, paidAmount, reset]);

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { borderRadius: "16px" } }}
    >
      <DialogTitle>استرداد دفعة</DialogTitle>

      <DialogContent>
        <Typography
          sx={{ mb: 1.5, fontSize: "10px", color: "var(--color-muted)" }}
        >
          المدفوع على هذا القسط: {formatMoney(paidAmount)}
        </Typography>

        <Grid container spacing={1.5}>
          <Grid item xs={12}>
            <Input
              register={register}
              registerName="amount"
              error={errors.amount?.message}
              label="قيمة الاسترداد"
              type="number"
              required
              valueAsNumber
            />
          </Grid>

          <Grid item xs={12}>
            <Input
              register={register}
              registerName="reason"
              error={errors.reason?.message}
              label="سبب الاسترداد"
              required
              multiline
              rows={2}
            />
          </Grid>

          <Grid item xs={12}>
            <Input
              register={register}
              registerName="refundedAt"
              error={errors.refundedAt?.message}
              label="تاريخ الاسترداد"
              type="date"
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 2, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          إلغاء
        </Button>

        <Button
          variant="contained"
          color="error"
          onClick={handleSubmit(onSubmit)}
          disabled={
            loading ||
            !Number(amount) ||
            Number(amount) <= 0 ||
            Number(amount) > paidAmount ||
            !String(reason || "").trim()
          }
        >
          تسجيل الاسترداد
        </Button>
      </DialogActions>
    </Dialog>
  );
};
