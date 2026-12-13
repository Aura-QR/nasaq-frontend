import {
  Avatar,
  Box,
  Chip,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  AccountBalanceWalletRounded,
  CheckCircleRounded,
  DirectionsBusRounded,
  EventRounded,
  PaymentsRounded,
  ReceiptLongRounded,
  ScheduleRounded,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";

import { useMyBus } from "@/utils/hooks/apis/financials/useBus";

import {
  formatMoney,
  mapBusServiceType,
  mapFeeStatus,
} from "@/utils/financial/financialUtils";

import {
  STUDENT_FINANCIAL_COLORS as COLORS,
  computeFeeTotals,
  getStatusTheme,
} from "./studentFinancials.logic";

import {
  StudentFinancialEmptyCard,
  StudentFinancialInstallmentsTable,
  StudentFinancialLoading,
  StudentFinancialPageHeader,
  StudentFinancialPageShell,
  StudentFinancialSectionCard,
  StudentFinancialStatCard,
  StudentFinancialStatsGrid,
  StudentFinancialSummaryBanner,
} from "./StudentFinancialWidgets";

const MyBus = () => {
  const navigate = useNavigate();

  const { busRecord, loading } = useMyBus();

  const handleBack = () => navigate("/student-dashboard");

  if (loading) {
    return <StudentFinancialLoading />;
  }

  if (!busRecord) {
    return (
      <StudentFinancialPageShell boxSx={null}>
        <StudentFinancialPageHeader
          onBack={handleBack}
          title="خطة الباص"
          subtitle="الاشتراك والرسوم والأقساط"
          icon={DirectionsBusRounded}
          iconColor={COLORS.gold}
          iconBackground={COLORS.goldLight}
        />

        <StudentFinancialEmptyCard
          icon={DirectionsBusRounded}
          iconColor={COLORS.gold}
          iconBackground={COLORS.goldLight}
          message="لا توجد بيانات باص متاحة حاليًا"
          minHeight={220}
          borderRadius="20px"
        />
      </StudentFinancialPageShell>
    );
  }

  const student = busRecord?.student || {};
  const bus = busRecord?.bus || {};
  const isEnrolled = Boolean(bus?.enrolled);

  const { fee, totalPaid, remaining } = computeFeeTotals(bus);

  const installments = Array.isArray(bus?.installments)
    ? bus.installments
    : [];

  if (!isEnrolled) {
    return (
      <StudentFinancialPageShell>
        <StudentFinancialPageHeader
          onBack={handleBack}
          title="خطة الباص"
          subtitle="الاشتراك والرسوم والأقساط"
          icon={DirectionsBusRounded}
          iconColor={COLORS.gold}
          iconBackground={COLORS.goldLight}
        />

        <Paper
          elevation={0}
          sx={{
            mt: 1.5,
            p: {
              xs: 2,
              md: 2.5,
            },
            borderRadius: "20px",
            border: `1px solid ${COLORS.border}`,
            background:
              "linear-gradient(90deg,#ffffff 0%,#fbfdff 60%,#fffaf2 100%)",
          }}
        >
          <Stack
            direction={{
              xs: "column",
              sm: "row",
            }}
            alignItems={{
              xs: "center",
              sm: "center",
            }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={1.4} alignItems="center">
              <Avatar
                variant="rounded"
                sx={{
                  width: 58,
                  height: 58,
                  borderRadius: "16px",
                  bgcolor: COLORS.goldLight,
                  color: COLORS.gold,
                }}
              >
                <DirectionsBusRounded sx={{ fontSize: 30 }} />
              </Avatar>

              <Box>
                <Typography
                  sx={{
                    color: COLORS.deepNavy,
                    fontWeight: 900,
                    fontSize: {
                      xs: "15px",
                      md: "17px",
                    },
                  }}
                >
                  غير مشترك في خدمة الباص
                </Typography>

                <Typography
                  sx={{
                    mt: 0.35,
                    color: COLORS.gray,
                    fontSize: "9px",
                    lineHeight: 1.8,
                  }}
                >
                  لا توجد رسوم أو أقساط باص مسجلة على حسابك حاليًا.
                </Typography>
              </Box>
            </Stack>

            <Chip
              icon={<ScheduleRounded />}
              label="غير مشترك"
              sx={{
                height: 30,
                bgcolor: COLORS.grayLight,
                color: COLORS.gray,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.gray,
                  fontSize: 14,
                },
              }}
            />
          </Stack>
        </Paper>

        <StudentFinancialStatsGrid>
          <StudentFinancialStatCard
            title="رسوم الباص"
            value={formatMoney(0)}
            icon={ReceiptLongRounded}
            color={COLORS.blue}
            background={COLORS.blueLight}
          />

          <StudentFinancialStatCard
            title="المدفوع"
            value={formatMoney(0)}
            icon={PaymentsRounded}
            color={COLORS.green}
            background={COLORS.greenLight}
          />

          <StudentFinancialStatCard
            title="عدد الأقساط"
            value="0"
            icon={EventRounded}
            color={COLORS.purple}
            background={COLORS.purpleLight}
          />
        </StudentFinancialStatsGrid>
      </StudentFinancialPageShell>
    );
  }

  const busStatusTheme = getStatusTheme(bus?.status);

  return (
    <StudentFinancialPageShell>
      <StudentFinancialPageHeader
        onBack={handleBack}
        title="خطة الباص"
        subtitle="الاشتراك والرسوم والأقساط"
        icon={DirectionsBusRounded}
        iconColor={COLORS.gold}
        iconBackground={COLORS.goldLight}
      />

      <StudentFinancialSummaryBanner
        icon={DirectionsBusRounded}
        iconColor={COLORS.gold}
        iconBackground={COLORS.goldLight}
        title="تفاصيل اشتراك الباص"
        subtitle={
          student?.name
            ? `الطالب: ${student.name}`
            : "تفاصيل الخدمة والأقساط"
        }
        chips={
          <>
            <Chip
              icon={<CheckCircleRounded />}
              label="مشترك"
              sx={{
                height: 29,
                bgcolor: COLORS.greenLight,
                color: COLORS.green,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.green,
                  fontSize: 14,
                },
              }}
            />

            <Chip
              icon={<DirectionsBusRounded />}
              label={mapBusServiceType(bus?.serviceType)}
              sx={{
                height: 29,
                bgcolor: COLORS.blueLight,
                color: COLORS.blue,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.blue,
                  fontSize: 14,
                },
              }}
            />

            <Chip
              label={mapFeeStatus(bus?.status)}
              sx={{
                height: 29,
                bgcolor: busStatusTheme.background,
                color: busStatusTheme.color,
                fontWeight: 900,
                fontSize: "8px",
              }}
            />
          </>
        }
      />

      <StudentFinancialStatsGrid>
        <StudentFinancialStatCard
          title="إجمالي رسوم الباص"
          value={formatMoney(fee)}
          icon={ReceiptLongRounded}
          color={COLORS.blue}
          background={COLORS.blueLight}
        />

        <StudentFinancialStatCard
          title="إجمالي المدفوع"
          value={formatMoney(totalPaid)}
          icon={PaymentsRounded}
          color={COLORS.green}
          background={COLORS.greenLight}
        />

        <StudentFinancialStatCard
          title="المتبقي"
          value={formatMoney(remaining)}
          icon={AccountBalanceWalletRounded}
          color={COLORS.red}
          background={COLORS.redLight}
        />
      </StudentFinancialStatsGrid>

      <StudentFinancialSectionCard
        title="أقساط الباص"
        subtitle="تفاصيل المبالغ ومواعيد الاستحقاق"
        mt={1.5}
        mdPadding={1.8}
        headerMb={1.2}
        badge={
          <Chip
            icon={<EventRounded />}
            label={`${installments.length} أقساط`}
            sx={{
              height: 29,
              bgcolor: COLORS.purpleLight,
              color: COLORS.purple,
              fontWeight: 900,
              fontSize: "8px",
              "& .MuiChip-icon": {
                color: COLORS.purple,
                fontSize: 14,
              },
            }}
          />
        }
      >
        <StudentFinancialInstallmentsTable
          installments={installments}
          emptyMessage="لا توجد أقساط لعرضها"
          emptyMinHeight={96}
          size="default"
          statusVariant="default"
          showStatusIcon={false}
          rowHoverBorder={false}
        />
      </StudentFinancialSectionCard>
    </StudentFinancialPageShell>
  );
};

export default MyBus;
