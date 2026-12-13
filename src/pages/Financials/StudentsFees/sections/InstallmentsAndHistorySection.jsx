import {
  DirectionsBusRounded,
  LocalActivityRounded,
  ReceiptLongRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { PaymentEventRow } from "@/components/financial/PaymentHistoryDialog";
import {
  formatDate,
  formatMoney,
  mapFeeStatus,
} from "@/utils/financial/financialUtils";
import {
  numberOf,
  statusChipSx,
  statusLabel,
} from "../studentFeesProfile.logic";

const ServiceCard = ({
  title,
  status,
  primary,
  secondary,
  icon,
  onClick,
  disabled,
}) => (
  <Paper
    elevation={0}
    sx={{
      p: 1.4,
      border: "1px solid rgba(36,74,112,.09)",
      borderRadius: "14px",
      bgcolor: "#fff",
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="flex-start"
      gap={1}
    >
      <Stack direction="row" spacing={1} alignItems="center">
        <Box
          sx={{
            width: 38,
            height: 38,
            display: "grid",
            placeItems: "center",
            borderRadius: "11px",
            bgcolor: "var(--color-gold-soft)",
            color: "var(--color-gold-dark)",
          }}
        >
          {icon}
        </Box>

        <Box>
          <Typography
            sx={{
              fontSize: "12px",
              fontWeight: 800,
              color: "var(--color-navy-deep)",
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{ mt: 0.25, fontSize: "10px", color: "var(--color-muted)" }}
          >
            {secondary}
          </Typography>
        </Box>
      </Stack>

      <Chip
        label={status}
        size="small"
        sx={{ fontSize: "9px", fontWeight: 800 }}
      />
    </Stack>

    <Typography
      sx={{
        mt: 1.25,
        fontSize: "16px",
        fontWeight: 800,
        color: "var(--color-navy-deep)",
      }}
    >
      {primary}
    </Typography>

    {onClick && (
      <Button
        fullWidth
        variant="outlined"
        onClick={onClick}
        disabled={disabled}
        sx={{
          mt: 1.25,
          minHeight: 38,
          borderRadius: "10px",
          fontSize: "10.5px",
          fontWeight: 800,
          textTransform: "none",
        }}
      >
        فتح السجل
      </Button>
    )}
  </Paper>
);

const InstallmentsAndHistorySection = ({
  installments,
  remaining,
  totalPaid,
  permissions,
  installmentPlansLoading,
  availableInstallmentPlansCount,
  actionLoading,
  paymentHistory,
  bus,
  busPaid,
  busRemaining,
  tripsCount,
  tripsRemaining,
  additionalFeesCount,
  additionalRemaining,
  studentId,
  onOpenSwitchPlan,
  onOpenPay,
  onOpenRefund,
  onSelectVoidTarget,
  onNavigate,
}) => (
  <>
    <Paper
      elevation={0}
      sx={{
        mt: 1.25,
        p: { xs: 1.5, md: 2 },
        border: "1px solid rgba(36,74,112,.09)",
        borderRadius: "18px",
        bgcolor: "var(--color-cream)",
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        gap={1}
        sx={{ mb: 1.5 }}
      >
        <Box>
          <Typography
            sx={{
              fontSize: "16px",
              fontWeight: 800,
              color: "var(--color-navy-deep)",
            }}
          >
            أقساط المصروفات الدراسية
          </Typography>

          <Typography
            sx={{ mt: 0.25, fontSize: "10px", color: "var(--color-muted)" }}
          >
            الدفع الجزئي مسموح حتى قيمة المتبقي في القسط.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          gap={1}
        >
          <Typography
            sx={{
              fontSize: "10px",
              fontWeight: 800,
              color: "var(--color-muted)",
            }}
          >
            المتبقي الكلي: {formatMoney(remaining)}
          </Typography>

          {permissions?.edit && (
            <Button
              size="small"
              variant="outlined"
              onClick={onOpenSwitchPlan}
              disabled={
                totalPaid > 0 ||
                installmentPlansLoading ||
                availableInstallmentPlansCount === 0
              }
              title={
                totalPaid > 0
                  ? "لا يمكن تغيير الخطة بعد تسجيل دفعات"
                  : "تغيير خطة التقسيط"
              }
              sx={{
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "10px",
                textTransform: "none",
                whiteSpace: "nowrap",
              }}
            >
              تغيير خطة التقسيط
            </Button>
          )}
        </Stack>
      </Stack>

      {installments.length === 0 ? (
        <Box
          sx={{
            p: 3,
            textAlign: "center",
            border: "1px dashed rgba(36,74,112,.16)",
            borderRadius: "14px",
            color: "var(--color-muted)",
            fontSize: "11px",
          }}
        >
          لا توجد أقساط لعرضها.
        </Box>
      ) : (
        <Stack spacing={1}>
          {installments.map((installment) => {
            const amount = numberOf(installment?.amount);
            const paid = numberOf(installment?.paidAmount);
            const installmentRemaining = Math.max(amount - paid, 0);
            const progress =
              amount > 0 ? Math.min(100, Math.max(0, (paid / amount) * 100)) : 0;
            const installmentStatus =
              installment?.status === "paid"
                ? "paid"
                : paid > 0
                  ? "partial"
                  : "unpaid";

            return (
              <Paper
                key={installment?._id || installment?.installmentNumber}
                elevation={0}
                sx={{
                  p: 1.25,
                  border: "1px solid rgba(36,74,112,.10)",
                  borderRadius: "13px",
                  bgcolor: "#fff",
                }}
              >
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "stretch", md: "center" }}
                  gap={1.2}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        bgcolor:
                          installmentStatus === "paid"
                            ? "rgba(116,201,154,.16)"
                            : "rgba(36,74,112,.06)",
                        color:
                          installmentStatus === "paid"
                            ? "#237449"
                            : "var(--color-muted)",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      {installment?.installmentNumber}
                    </Box>

                    <Box>
                      <Typography
                        sx={{
                          fontSize: "12px",
                          fontWeight: 800,
                          color: "var(--color-navy-deep)",
                        }}
                      >
                        القسط {installment?.installmentNumber}
                      </Typography>

                      <Typography
                        sx={{
                          mt: 0.2,
                          fontSize: "9.5px",
                          color: "var(--color-muted)",
                        }}
                      >
                        استحقاق {formatDate(installment?.dueDate)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Box sx={{ minWidth: { md: 180 } }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      gap={1}
                    >
                      <Typography
                        sx={{ fontSize: "10px", color: "var(--color-muted)" }}
                      >
                        {formatMoney(paid)} من {formatMoney(amount)}
                      </Typography>

                      <Chip
                        label={statusLabel(installmentStatus)}
                        size="small"
                        sx={{
                          ...statusChipSx(installmentStatus),
                          fontSize: "8.5px",
                          fontWeight: 800,
                          height: 24,
                        }}
                      />
                    </Stack>

                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{
                        mt: 0.7,
                        height: 5,
                        borderRadius: 10,
                        bgcolor: "rgba(36,74,112,.08)",
                        "& .MuiLinearProgress-bar": { borderRadius: 10 },
                      }}
                    />

                    <Typography
                      sx={{
                        mt: 0.45,
                        fontSize: "9px",
                        color: "var(--color-muted)",
                      }}
                    >
                      المتبقي: {formatMoney(installmentRemaining)}
                    </Typography>
                  </Box>

                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    gap={0.75}
                  >
                    {permissions?.edit && installmentStatus !== "paid" && (
                      <Button
                        variant="contained"
                        onClick={() => onOpenPay(installment)}
                        disabled={actionLoading}
                        sx={{
                          minWidth: 118,
                          borderRadius: "10px",
                          fontSize: "10px",
                          fontWeight: 800,
                          textTransform: "none",
                        }}
                      >
                        تسجيل دفعة
                      </Button>
                    )}

                    {permissions?.edit && paid > 0 && (
                      <Button
                        variant="outlined"
                        color="error"
                        onClick={() => onOpenRefund(installment)}
                        disabled={actionLoading}
                        sx={{
                          minWidth: 118,
                          borderRadius: "10px",
                          fontSize: "10px",
                          fontWeight: 800,
                          textTransform: "none",
                        }}
                      >
                        استرداد
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Paper>

    <Paper
      elevation={0}
      sx={{
        mt: 1.25,
        p: { xs: 1.5, md: 2 },
        border: "1px solid rgba(36,74,112,.09)",
        borderRadius: "18px",
        bgcolor: "var(--color-cream)",
      }}
    >
      <Typography
        sx={{
          fontSize: "16px",
          fontWeight: 800,
          color: "var(--color-navy-deep)",
        }}
      >
        سجل الدفعات
      </Typography>

      <Typography
        sx={{
          mt: 0.25,
          mb: 1.5,
          fontSize: "10px",
          color: "var(--color-muted)",
        }}
      >
        سجل موثّق: الإلغاء والاسترداد لا يحذفان الدفعة الأصلية.
      </Typography>

      {paymentHistory.length === 0 ? (
        <Box
          sx={{
            p: 3,
            textAlign: "center",
            border: "1px dashed rgba(36,74,112,.16)",
            borderRadius: "14px",
            color: "var(--color-muted)",
            fontSize: "11px",
          }}
        >
          لا توجد دفعات مسجلة حتى الآن.
        </Box>
      ) : (
        <Stack spacing={0}>
          {paymentHistory.map((event) => (
            <PaymentEventRow
              key={event.eventKey}
              event={event}
              label={`القسط ${event?.installmentNumber}`}
              onVoid={onSelectVoidTarget}
            />
          ))}
        </Stack>
      )}
    </Paper>

    <Paper
      elevation={0}
      sx={{
        mt: 1.25,
        p: { xs: 1.5, md: 2 },
        border: "1px solid rgba(36,74,112,.09)",
        borderRadius: "18px",
        bgcolor: "var(--color-cream)",
      }}
    >
      <Typography
        sx={{
          fontSize: "16px",
          fontWeight: 800,
          color: "var(--color-navy-deep)",
        }}
      >
        أرصدة الخدمات الأخرى
      </Typography>

      <Typography
        sx={{
          mt: 0.25,
          mb: 1.5,
          fontSize: "10px",
          color: "var(--color-muted)",
        }}
      >
        الباص والرحلات والرسوم الإضافية مستقلة عن رصيد المصروفات الدراسية.
      </Typography>

      <Grid container spacing={1.25}>
        <Grid item xs={12} md={4}>
          <ServiceCard
            title="الباص"
            status={
              bus?.enrolled ? mapFeeStatus(bus?.status) : "غير مشترك"
            }
            primary={
              bus?.enrolled
                ? `${formatMoney(busRemaining)} متبقي`
                : "لا يوجد اشتراك"
            }
            secondary={
              bus?.enrolled
                ? `المدفوع ${formatMoney(busPaid)}`
                : "سجل مستقل"
            }
            icon={<DirectionsBusRounded />}
            onClick={
              permissions?.read
                ? () => onNavigate(`/financial/records/${studentId}/bus`)
                : undefined
            }
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <ServiceCard
            title="الرحلات"
            status={`${tripsCount} رحلة`}
            primary={`${formatMoney(tripsRemaining)} متبقي`}
            secondary="أرصدة الرحلات مستقلة"
            icon={<LocalActivityRounded />}
            onClick={
              permissions?.read
                ? () => onNavigate(`/financial/records/${studentId}/trips`)
                : undefined
            }
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <ServiceCard
            title="الرسوم الإضافية"
            status={`${additionalFeesCount} رسوم`}
            primary={`${formatMoney(additionalRemaining)} متبقي`}
            secondary="كتب / زي / أنشطة وغيرها"
            icon={<ReceiptLongRounded />}
            onClick={
              permissions?.read
                ? () => onNavigate("/financial/additional-fees")
                : undefined
            }
          />
        </Grid>
      </Grid>
    </Paper>
  </>
);

export default InstallmentsAndHistorySection;
