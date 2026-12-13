import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";

import { formatMoney, mapFeeStatus } from "@/utils/financial/financialUtils";

const AdditionalFeesTable = ({
  additionalFeeRows,
  canEdit,
  onPayFee,
  onOpenHistory,
  onCancelSale,
}) => {
  if (additionalFeeRows.length === 0) return null;

  return (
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
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        gap={1}
        mb={1.25}
      >
        <Box>
          <Typography
            sx={{
              fontSize: "14px",
              fontWeight: 800,
              color: "var(--color-navy-deep)",
            }}
          >
            الرسوم الإضافية المستحقة
          </Typography>
          <Typography
            sx={{ mt: 0.25, fontSize: "10px", color: "var(--color-muted)" }}
          >
            يتم سداد الرسم الإضافي بالقيمة المستحقة كاملة دون رقم قسط.
          </Typography>
        </Box>
        <Chip size="small" label={`${additionalFeeRows.length} رسوم`} />
      </Stack>

      <Box sx={{ overflowX: "auto" }}>
        <Box
          component="table"
          sx={{
            width: "100%",
            minWidth: 720,
            borderCollapse: "separate",
            borderSpacing: "0 8px",
            "& th": {
              p: 1,
              bgcolor: "rgba(36,74,112,.045)",
              fontSize: "10px",
              textAlign: "right",
            },
            "& td": {
              p: 1,
              bgcolor: "white",
              borderTop: "1px solid rgba(36,74,112,.08)",
              borderBottom: "1px solid rgba(36,74,112,.08)",
              fontSize: "11px",
            },
          }}
        >
          <thead>
            <tr>
              <th>الرسم</th>
              <th>القيمة</th>
              <th>المدفوع</th>
              <th>المتبقي</th>
              <th>الحالة</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {additionalFeeRows.map((item, index) => (
              <tr key={`${item.feeId}-${index}`}>
                <td>{item.name}</td>
                <td>{formatMoney(item.amount)}</td>
                <td>{formatMoney(item.paid)}</td>
                <td>{formatMoney(item.remaining)}</td>
                <td>
                  <Chip size="small" label={mapFeeStatus(item.status)} />
                </td>
                <td>
                  <Stack direction="row" gap={0.75} justifyContent="center">
                    {canEdit && item.remaining > 0 ? (
                      <Button
                        variant="contained"
                        onClick={() => onPayFee(item)}
                        sx={{
                          minHeight: 34,
                          borderRadius: "9px",
                          fontSize: "9.5px",
                          fontWeight: 800,
                        }}
                      >
                        تسجيل سداد
                      </Button>
                    ) : null}
                    {Array.isArray(item.raw?.payments) &&
                    item.raw.payments.length > 0 ? (
                      <Button
                        variant="outlined"
                        onClick={() => onOpenHistory(item)}
                        sx={{
                          minHeight: 34,
                          borderRadius: "9px",
                          fontSize: "9.5px",
                          fontWeight: 800,
                        }}
                      >
                        السجل
                      </Button>
                    ) : null}
                    {canEdit && item.raw?.feeItemId && item.paid <= 0 ? (
                      <Button
                        variant="outlined"
                        color="error"
                        onClick={() => onCancelSale(item)}
                        sx={{
                          minHeight: 34,
                          borderRadius: "9px",
                          fontSize: "9.5px",
                          fontWeight: 800,
                        }}
                      >
                        إلغاء البيع
                      </Button>
                    ) : null}
                    {!(canEdit && item.remaining > 0) &&
                    !(item.raw?.payments?.length > 0)
                      ? "—"
                      : null}
                  </Stack>
                </td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
    </Paper>
  );
};

export default AdditionalFeesTable;
