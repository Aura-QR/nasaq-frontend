import { Box, Paper, Typography } from "@mui/material";

import Back from "@/components/Back/Back";
import Container from "@/components/Container/Container";
import PaymentHistoryDialog from "@/components/financial/PaymentHistoryDialog";
import VoidPaymentDialog from "@/components/financial/VoidPaymentDialog";
import Loading from "@/components/Loading";
import FeeItemSalePanel from "./components/FeeItemSalePanel";
import TuitionDiscountsPanel from "./components/TuitionDiscountsPanel";
import AdditionalFeesTable from "./sections/AdditionalFeesTable";
import InstallmentsAndHistorySection from "./sections/InstallmentsAndHistorySection";
import {
  AdditionalFeePayDialog,
  PayDialog,
  RefundDialog,
  SwitchPlanDialog,
} from "./sections/ProfileDialogs";
import TuitionSummaryCard from "./sections/TuitionSummaryCard";
import { useStudentFeesProfile } from "./useStudentFeesProfile";

const FinancialRecordProfilePage = () => {
  const vm = useStudentFeesProfile();

  if (vm.loading) {
    return (
      <Container>
        <Loading />
      </Container>
    );
  }

  if (!vm.financialRecord) {
    return (
      <Container>
        <Back title="الملف المالي للطالب" />

        <Paper
          elevation={0}
          sx={{
            mt: 2,
            p: 4,
            textAlign: "center",
            border: "1px dashed rgba(36,74,112,.18)",
            borderRadius: "16px",
            bgcolor: "var(--color-cream)",
          }}
        >
          <Typography
            sx={{ fontWeight: 800, color: "var(--color-navy-deep)" }}
          >
            لا يوجد سجل مالي لهذا الطالب
          </Typography>

          <Typography
            sx={{ mt: 0.5, fontSize: "10px", color: "var(--color-muted)" }}
          >
            السجل المالي لا يتم إنشاؤه يدويًا من الواجهة.
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container>
      <Box dir="rtl" sx={{ pb: 4 }}>
        <Back title="الملف المالي للطالب" />

        <TuitionSummaryCard
          studentName={vm.studentName}
          academicYearLabel={vm.academicYearLabel}
          className={vm.className}
          planName={vm.planName}
          tuitionStatus={vm.tuitionStatus}
          summaryCellCount={vm.summaryCellCount}
          originalFee={vm.originalFee}
          surchargeAmount={vm.surchargeAmount}
          surchargePercentage={vm.surchargePercentage}
          discountAmount={vm.discountAmount}
          discount={vm.discount}
          netFee={vm.netFee}
          totalPaid={vm.totalPaid}
        />

        <AdditionalFeesTable
          additionalFeeRows={vm.additionalFeeRows}
          canEdit={Boolean(vm.permissions?.edit)}
          onPayFee={vm.handleOpenAdditionalPay}
          onOpenHistory={vm.setHistoryFee}
          onCancelSale={vm.handleCancelFeeItemSale}
        />

        <InstallmentsAndHistorySection
          installments={vm.installments}
          remaining={vm.remaining}
          totalPaid={vm.totalPaid}
          permissions={vm.permissions}
          installmentPlansLoading={vm.installmentPlansLoading}
          availableInstallmentPlansCount={vm.availableInstallmentPlans.length}
          actionLoading={vm.actionLoading}
          paymentHistory={vm.paymentHistory}
          bus={vm.bus}
          busPaid={vm.busPaid}
          busRemaining={vm.busRemaining}
          tripsCount={vm.trips.length}
          tripsRemaining={vm.tripsRemaining}
          additionalFeesCount={vm.additionalFees.length}
          additionalRemaining={vm.additionalRemaining}
          studentId={vm.studentId}
          onOpenSwitchPlan={vm.handleOpenSwitchPlan}
          onOpenPay={vm.handleOpenPay}
          onOpenRefund={vm.handleOpenRefund}
          onSelectVoidTarget={vm.setVoidTarget}
          onNavigate={vm.navigate}
        />

        <TuitionDiscountsPanel
          tuition={vm.tuition}
          discounts={vm.activeDiscounts}
          loadingList={vm.discountsLoading}
          studentId={vm.studentId}
          academicYearId={vm.academicYearId}
          canEdit={!!vm.permissions?.edit}
          onChanged={vm.refetch}
        />

        <FeeItemSalePanel
          studentId={vm.studentId}
          academicYearId={vm.academicYearId}
          canEdit={!!vm.permissions?.edit}
          onChanged={vm.refetch}
        />

        <SwitchPlanDialog
          open={vm.switchPlanOpen}
          planName={vm.planName}
          selectedPlanId={vm.selectedPlanId}
          availableInstallmentPlans={vm.availableInstallmentPlans}
          selectedPlan={vm.selectedPlan}
          installmentPlansLoading={vm.installmentPlansLoading}
          switchPlanLoading={vm.switchPlanLoading}
          onSelectPlanId={vm.setSelectedPlanId}
          onClose={vm.handleCloseSwitchPlan}
          onConfirm={vm.handleSwitchPlan}
        />

        <AdditionalFeePayDialog
          open={vm.additionalPayOpen}
          onClose={vm.handleCloseAdditionalPay}
          item={vm.selectedAdditionalFee}
          loading={vm.additionalPayLoading}
          onSubmit={vm.handleAdditionalFeePayment}
        />

        <VoidPaymentDialog
          open={Boolean(vm.voidTarget)}
          onClose={() => vm.setVoidTarget(null)}
          onVoided={vm.refetch}
          studentId={vm.studentId}
          academicYearId={vm.academicYearId}
          title={
            vm.voidTarget
              ? `المصروفات الدراسية · القسط ${vm.voidTarget.installmentNumber}`
              : ""
          }
          target={
            vm.voidTarget
              ? {
                  section: "tuition",
                  installmentNumber: vm.voidTarget.installmentNumber,
                  paymentIndex: vm.voidTarget.paymentIndex,
                  amount: vm.voidTarget.amount,
                  paidAt: vm.voidTarget.paidAt,
                }
              : null
          }
        />

        <PaymentHistoryDialog
          open={Boolean(vm.historyFee)}
          onClose={() => vm.setHistoryFee(null)}
          onChanged={vm.refetch}
          title={vm.historyFee?.name}
          payments={vm.historyFee?.raw?.payments}
          studentId={vm.studentId}
          academicYearId={vm.academicYearId}
          target={
            vm.historyFee
              ? {
                  section: "additionalFee",
                  additionalFeeId: vm.historyFee.feeId,
                }
              : null
          }
        />

        <PayDialog
          open={vm.payOpen}
          onClose={vm.closeDialogs}
          installment={vm.selectedInstallment}
          loading={vm.actionLoading}
          onSubmit={vm.handlePay}
          studentName={vm.studentName}
        />

        <RefundDialog
          open={vm.refundOpen}
          onClose={vm.closeDialogs}
          installment={vm.selectedInstallment}
          loading={vm.actionLoading}
          onSubmit={vm.handleRefund}
        />
      </Box>
    </Container>
  );
};

export default FinancialRecordProfilePage;
