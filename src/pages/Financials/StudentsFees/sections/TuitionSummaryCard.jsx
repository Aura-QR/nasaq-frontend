import { Box, Chip, Paper, Stack, Typography } from "@mui/material";

import { formatMoney } from "@/utils/financial/financialUtils";
import { statusChipSx, statusLabel } from "../studentFeesProfile.logic";

const SummaryCell = ({ label, value, tone }) => (
  <Box
    sx={{
      p: 1.5,
      bgcolor: "#fff",
      minWidth: 0,
      ...(tone === "discount" ? { "& .value": { color: "#237449" } } : {}),
    }}
  >
    <Typography
      sx={{ fontSize: "10px", color: "var(--color-muted)", fontWeight: 700 }}
    >
      {label}
    </Typography>

    <Typography
      className="value"
      sx={{
        mt: 0.4,
        fontSize: "17px",
        fontWeight: 800,
        color: "var(--color-navy-deep)",
        overflowWrap: "anywhere",
      }}
    >
      {value}
    </Typography>
  </Box>
);

const TuitionSummaryCard = ({
  studentName,
  academicYearLabel,
  className,
  planName,
  tuitionStatus,
  summaryCellCount,
  originalFee,
  surchargeAmount,
  surchargePercentage,
  discountAmount,
  discount,
  netFee,
  totalPaid,
}) => (
  <Paper
    elevation={0}
    sx={{
      mt: 1.25,
      p: { xs: 1.5, md: 2 },
      border: "1px solid rgba(36,74,112,.09)",
      borderRadius: "18px",
      bgcolor: "var(--color-cream)",
      boxShadow: "0 12px 28px rgba(18,47,77,.05)",
    }}
  >
    <Stack
      direction={{ xs: "column", md: "row" }}
      alignItems={{ xs: "flex-start", md: "center" }}
      justifyContent="space-between"
      gap={1.5}
    >
      <Box>
        <Typography
          sx={{
            fontSize: "20px",
            fontWeight: 800,
            color: "var(--color-navy-deep)",
          }}
        >
          {studentName}
        </Typography>

        <Typography
          sx={{ mt: 0.35, fontSize: "10.5px", color: "var(--color-muted)" }}
        >
          {academicYearLabel}
          {" · "}
          {className}
          {" · "}
          خطة: {planName}
        </Typography>
      </Box>

      <Chip
        label={statusLabel(tuitionStatus)}
        sx={{
          ...statusChipSx(tuitionStatus),
          fontWeight: 800,
          fontSize: "10px",
        }}
      />
    </Stack>

    <Box
      sx={{
        mt: 1.7,
        display: "grid",
        gridTemplateColumns:
          summaryCellCount > 3
            ? {
                xs: "1fr",
                sm: "repeat(2,1fr)",
                lg: `repeat(${summaryCellCount},1fr)`,
              }
            : {
                xs: "1fr",
                sm: "repeat(3,1fr)",
              },
        gap: "1px",
        bgcolor: "rgba(36,74,112,.10)",
        border: "1px solid rgba(36,74,112,.10)",
        borderRadius: "12px",
        overflow: "hidden",
      }}
    >
      <SummaryCell label="الرسوم الأصلية" value={formatMoney(originalFee)} />

      {surchargeAmount > 0 && (
        <SummaryCell
          label={`رسوم غير المحليين${
            surchargePercentage ? ` ${surchargePercentage}%` : ""
          }`}
          value={`+ ${formatMoney(surchargeAmount)}`}
        />
      )}

      {discountAmount > 0 && (
        <SummaryCell
          label={
            discount?.name
              ? `${discount.name}${
                  discount?.percentage ? ` ${discount.percentage}%` : ""
                }`
              : "الخصم"
          }
          value={`− ${formatMoney(discountAmount)}`}
          tone="discount"
        />
      )}

      <SummaryCell label="صافي المطلوب" value={formatMoney(netFee)} />

      <SummaryCell label="المدفوع" value={formatMoney(totalPaid)} />
    </Box>
  </Paper>
);

export default TuitionSummaryCard;
