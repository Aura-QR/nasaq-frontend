import { useMemo } from "react";
import { Chip } from "@mui/material";

import {
  AccountBalanceWalletRounded,
  CalendarMonthRounded,
  CheckCircleRounded,
  PaymentsRounded,
  ReceiptLongRounded,
  SchoolRounded,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";

import { useMyFinancialRecord } from "@/utils/hooks/apis/financials/useMyFinancialRecord";
import { useFinancialAcademicYears } from "@/utils/hooks/apis/financials/useFinancialAcademicYears";
import { formatMoney } from "@/utils/financial/financialUtils";

import {
  FEE_STATUS_LABELS,
  STUDENT_FINANCIAL_COLORS as COLORS,
  computeFeeTotals,
  getStatusTheme,
  normalizeId,
  resolveAcademicYearLabel,
  sortInstallments,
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

const MyFinancialRecord = () => {
  const navigate = useNavigate();

  const { financialRecord, loading } = useMyFinancialRecord();

  const academicYearId = normalizeId(financialRecord?.academicYearId);

  const { getAcademicYearLabel, loadingAcademicYears } =
    useFinancialAcademicYears(academicYearId ? [academicYearId] : []);

  const academicYearLabel = useMemo(
    () =>
      resolveAcademicYearLabel(
        financialRecord,
        academicYearId,
        getAcademicYearLabel
      ),
    [financialRecord, academicYearId, getAcademicYearLabel]
  );

  const tuition = financialRecord?.tuition || {};
  const {
    fee: totalFee,
    totalPaid,
    remaining,
  } = computeFeeTotals(tuition);

  const installments = useMemo(
    () => sortInstallments(tuition?.installments),
    [tuition?.installments]
  );

  const handleBack = () => navigate("/student-dashboard");

  if (loading || (academicYearId && loadingAcademicYears)) {
    return <StudentFinancialLoading />;
  }

  if (!financialRecord) {
    return (
      <StudentFinancialPageShell boxSx={{ width: "100%" }}>
        <StudentFinancialPageHeader
          onBack={handleBack}
          title="سجلي المالي"
          subtitle="الرسوم والمدفوعات والأقساط"
          icon={AccountBalanceWalletRounded}
          iconColor={COLORS.gold}
          iconBackground={COLORS.goldLight}
        />

        <StudentFinancialEmptyCard
          icon={ReceiptLongRounded}
          iconColor={COLORS.blue}
          iconBackground={COLORS.blueLight}
          message="لا يوجد سجل مالي متاح حالياً"
          minHeight={230}
          borderRadius="22px"
        />
      </StudentFinancialPageShell>
    );
  }

  const tuitionTheme = getStatusTheme(tuition?.status, "record");

  return (
    <StudentFinancialPageShell>
      <StudentFinancialPageHeader
        onBack={handleBack}
        title="سجلي المالي"
        subtitle="الرسوم والمدفوعات والأقساط"
        icon={AccountBalanceWalletRounded}
        iconColor={COLORS.gold}
        iconBackground={COLORS.goldLight}
      />

      <StudentFinancialSummaryBanner
        variant="record"
        icon={AccountBalanceWalletRounded}
        iconColor={COLORS.blue}
        iconBackground={COLORS.blueLight}
        title="ملخص الرسوم الدراسية"
        subtitle="تفاصيل الرسوم والمدفوعات والأقساط"
        chips={
          <>
            <Chip
              icon={<SchoolRounded />}
              label={`السنة الدراسية: ${academicYearLabel}`}
              sx={{
                height: 29,
                bgcolor: COLORS.blueLight,
                color: COLORS.navy,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.blue,
                  fontSize: 14,
                },
              }}
            />

            <Chip
              icon={<CheckCircleRounded />}
              label={`الحالة: ${
                FEE_STATUS_LABELS[tuition?.status] || "غير مدفوعة"
              }`}
              sx={{
                height: 29,
                bgcolor: tuitionTheme.background,
                color: tuitionTheme.color,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: tuitionTheme.color,
                  fontSize: 14,
                },
              }}
            />
          </>
        }
      />

      <StudentFinancialStatsGrid>
        <StudentFinancialStatCard
          title="إجمالي الرسوم"
          value={formatMoney(totalFee)}
          icon={ReceiptLongRounded}
          color={COLORS.blue}
          background={COLORS.blueLight}
          hoverEffect
        />

        <StudentFinancialStatCard
          title="إجمالي المدفوع"
          value={formatMoney(totalPaid)}
          icon={PaymentsRounded}
          color={COLORS.green}
          background={COLORS.greenLight}
          hoverEffect
        />

        <StudentFinancialStatCard
          title="المتبقي"
          value={formatMoney(remaining)}
          icon={AccountBalanceWalletRounded}
          color={COLORS.red}
          background={COLORS.redLight}
          hoverEffect
        />
      </StudentFinancialStatsGrid>

      <StudentFinancialSectionCard
        title="أقساط الرسوم الدراسية"
        subtitle="تفاصيل قيمة كل قسط وموعد استحقاقه"
        mt={1.5}
        mdPadding={2}
        headerMb={1.3}
        badge={
          <Chip
            icon={<CalendarMonthRounded />}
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
          emptyMinHeight={100}
          size="default"
          statusVariant="record"
          showStatusIcon={true}
          rowHoverBorder={true}
        />
      </StudentFinancialSectionCard>
    </StudentFinancialPageShell>
  );
};

export default MyFinancialRecord;
