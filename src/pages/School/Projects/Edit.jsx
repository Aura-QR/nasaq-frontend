import { useParams } from "react-router-dom";
import { useProject } from "@/utils/hooks/apis/useProject";
import ProjectForm from "./ProjectForm";

const Edit = () => {
  const { id } = useParams();
  const { project, loading } = useProject(id);

  return (
    <ProjectForm
      mode="edit"
      id={id}
      project={project}
      projectLoading={loading}
    />
  );
};

export default Edit;
