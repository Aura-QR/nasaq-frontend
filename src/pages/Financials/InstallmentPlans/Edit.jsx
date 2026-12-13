import { useParams } from "react-router-dom";
import { useInstallmentPlan } from "@/utils/hooks/apis/financials/useInstallmentPlan";
import InstallmentPlanForm from "./InstallmentPlanForm";

const InstallmentPlansEditPage = () => {
  const { id } = useParams();
  const { installmentPlan, loading } = useInstallmentPlan(id);

  return (
    <InstallmentPlanForm
      mode="edit"
      id={id}
      installmentPlan={installmentPlan}
      installmentPlanLoading={loading}
    />
  );
};

export default InstallmentPlansEditPage;
