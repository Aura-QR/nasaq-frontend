import ExamBuilderPage from "@/components/Exams/ExamBuilder/ExamBuilderPage";
import useGradingSystem from "@/utils/hooks/useGradingSystem";

const TeacherExamAdd = () => {
  const gradingSystem = useGradingSystem();
  return <ExamBuilderPage variant="teacher" gradingSystem={gradingSystem} />;
};

export default TeacherExamAdd;
