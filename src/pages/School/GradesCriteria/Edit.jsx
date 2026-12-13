import { useParams } from "react-router-dom";
import { useGradesCriteria } from "@/utils/hooks/apis/useGradesCriteria";
import GradesCriteriaForm from "./GradesCriteriaForm";

const Edit = () => {
  const { id } = useParams();
  const { gradesCriteria, loading } = useGradesCriteria(id);

  return (
    <GradesCriteriaForm
      mode="edit"
      id={id}
      gradesCriteria={gradesCriteria}
      criteriaLoading={loading}
    />
  );
};

export default Edit;
