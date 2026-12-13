import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  ArrowBackRounded,
  CalendarMonthRounded,
  QuizRounded,
  SaveRounded,
} from "@mui/icons-material";

import nasaqLogo from "../../../images/wadq-logo.png";
import { useExamBuilder } from "./useExamBuilder";
import ExamMetadataAndClasses from "./sections/ExamMetadataAndClasses";
import ExamQuestionsEditor from "./sections/ExamQuestionsEditor";

const ExamBuilderPage = ({
  variant = "teacher",
  gradingSystem = "flexible",
}) => {
  const {
    isTeacherVariant,
    ministry,
    isEdit,
    isMakeupEdit,
    makeupOriginal,
    navigate,
    loadingOptions,
    loadingExam,
    saving,
    optionsError,
    offerings,
    classes,
    lectureClasses,
    subjectOfferingId,
    classIds,
    examType,
    examMaxGrade,
    setExamMaxGrade,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    duration,
    setDuration,
    questions,
    setQuestions,
    validationErrors,
    criteriaLoading,
    criteriaChecked,
    criteriaError,
    hasGradesCriteria,
    enabledExamTypes,
    availableClasses,
    completedQuestions,
    submitDisabled,
    marksSummaryGrade,
    loadOptions,
    handleSubjectOfferingChange,
    handleExamTypeChange,
    toggleClass,
    updateQuestion,
    updateOption,
    addQuestionCard,
    duplicateQuestion,
    removeQuestion,
    handleSubmit,
  } = useExamBuilder({ variant, gradingSystem });

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      dir="rtl"
      sx={{
        minHeight: "100vh",
        backgroundColor: "#fff",
        color: "var(--color-navy-deep, #122F4D)",
        py: { xs: 2, sm: 2.5, md: 3.5 },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "1680px",
          mx: "auto",
          px: { xs: 2, sm: 3, md: 4, lg: 5 },
        }}
      >
        {makeupOriginal && (
          <Typography sx={{ mb: 2 }} fontWeight={700}>
            اختبار بديل لـ:{" "}
            {makeupOriginal.title ||
              makeupOriginal.startDate ||
              "الاختبار الأصلي"}
          </Typography>
        )}

        <Paper
          elevation={0}
          sx={{
            position: "relative",
            overflow: "hidden",
            p: { xs: 2.2, md: 3 },
            borderRadius: "24px",
            color: "white",
            background:
              "linear-gradient(120deg, #173B5E 0%, #244F78 55%, #2C5C87 100%)",
            boxShadow: "0 18px 45px rgba(18,47,77,.18)",
            "&::after": {
              content: '""',
              position: "absolute",
              width: 320,
              height: 320,
              left: -80,
              top: -120,
              border: "1px solid rgba(255,255,255,.08)",
              borderRadius: "50%",
            },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.5}
            sx={{ position: "relative", zIndex: 1 }}
          >
            <Stack direction="row" alignItems="center" spacing={1.6}>
              <Box
                sx={{
                  width: { xs: 52, md: 60 },
                  height: { xs: 52, md: 60 },
                  p: 0.8,
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  backgroundColor: "#fff",
                  borderRadius: "16px",
                  boxShadow: "0 8px 20px rgba(0,0,0,.12)",
                }}
              >
                <Box
                  component="img"
                  src={nasaqLogo}
                  alt="نسق"
                  sx={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              </Box>

              <Box>
                <Chip
                  icon={<QuizRounded />}
                  label="بوابة المعلم"
                  size="small"
                  sx={{
                    mb: 0.8,
                    height: 27,
                    color: "#F2D792",
                    backgroundColor: "rgba(242,215,146,.12)",
                    border: "1px solid rgba(242,215,146,.22)",
                    fontSize: "12px",
                    fontWeight: 800,
                    "& .MuiChip-icon": { color: "inherit", fontSize: 16 },
                  }}
                />
                <Typography
                  sx={{
                    fontSize: { xs: "24px", md: "32px" },
                    fontWeight: 900,
                    lineHeight: 1.2,
                  }}
                >
                  {isEdit ? "تعديل الاختبار" : "إنشاء اختبار جديد"}
                </Typography>
                <Typography
                  sx={{
                    mt: 0.5,
                    color: "rgba(255,255,255,.80)",
                    fontSize: { xs: "12.5px", md: "14px" },
                  }}
                >
                  {isEdit
                    ? "عدّل بيانات الاختبار والفصول والأسئلة ثم احفظ التغييرات."
                    : "حدد المادة والفصول ثم أضف الأسئلة والإجابات الصحيحة."}
                </Typography>
              </Box>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
              <Button
                type="button"
                onClick={() => navigate("/teacher/exams")}
                variant="outlined"
                startIcon={<ArrowBackRounded />}
                sx={{
                  minHeight: 44,
                  px: 2,
                  borderColor: "rgba(255,255,255,.28)",
                  color: "white",
                  borderRadius: "12px",
                  fontSize: "10px",
                  fontWeight: 800,
                  textTransform: "none",
                  "&:hover": {
                    borderColor: "rgba(255,255,255,.5)",
                    backgroundColor: "rgba(255,255,255,.08)",
                  },
                  "& .MuiButton-startIcon": {
                    marginLeft: "6px",
                    marginRight: 0,
                  },
                }}
              >
                اختباراتي
              </Button>

              <Button
                type="submit"
                disabled={submitDisabled}
                variant="contained"
                startIcon={
                  saving ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <SaveRounded />
                  )
                }
                sx={{
                  minHeight: 42,
                  px: 2.1,
                  borderRadius: "12px",
                  color: "var(--color-navy-deep, #122F4D)",
                  backgroundColor: "#F2D792",
                  boxShadow: "none",
                  fontSize: "10px",
                  fontWeight: 900,
                  textTransform: "none",
                  "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
                  "& .MuiButton-startIcon": {
                    marginLeft: "6px",
                    marginRight: 0,
                  },
                }}
              >
                {saving
                  ? isEdit
                    ? "جارٍ حفظ التعديلات"
                    : "جارٍ إنشاء الاختبار"
                  : isEdit
                    ? "حفظ التعديلات"
                    : "حفظ الاختبار"}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {optionsError && (
          <Alert
            severity="warning"
            action={
              <Button type="button" size="small" onClick={loadOptions}>
                إعادة المحاولة
              </Button>
            }
            sx={{ mt: 1.4, borderRadius: "14px" }}
          >
            {optionsError}
          </Alert>
        )}

        {isEdit && loadingExam && (
          <Alert severity="info" sx={{ mt: 1.4, borderRadius: "14px" }}>
            جاري تحميل بيانات الاختبار...
          </Alert>
        )}

        <Box
          sx={{
            mt: 1.4,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "minmax(0, 1.05fr) minmax(0, 1.65fr)",
            },
            gap: 1.3,
            alignItems: "start",
          }}
        >
          <ExamMetadataAndClasses
            isTeacherVariant={isTeacherVariant}
            ministry={ministry}
            isEdit={isEdit}
            isMakeupEdit={isMakeupEdit}
            loadingOptions={loadingOptions}
            offerings={offerings}
            classes={classes}
            lectureClasses={lectureClasses}
            subjectOfferingId={subjectOfferingId}
            onSubjectOfferingChange={handleSubjectOfferingChange}
            examMaxGrade={examMaxGrade}
            onExamMaxGradeChange={setExamMaxGrade}
            criteriaLoading={criteriaLoading}
            criteriaChecked={criteriaChecked}
            criteriaError={criteriaError}
            hasGradesCriteria={hasGradesCriteria}
            examType={examType}
            onExamTypeChange={handleExamTypeChange}
            enabledExamTypes={enabledExamTypes}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
            duration={duration}
            onDurationChange={setDuration}
            availableClasses={availableClasses}
            classIds={classIds}
            onToggleClass={toggleClass}
            validationErrors={validationErrors}
            completedQuestions={completedQuestions}
            totalQuestions={questions.length}
          />

          <ExamQuestionsEditor
            questions={questions}
            validationErrors={validationErrors}
            marksSummaryGrade={marksSummaryGrade}
            onQuestionsChange={setQuestions}
            onAddQuestionCard={addQuestionCard}
            onDuplicateQuestion={duplicateQuestion}
            onRemoveQuestion={removeQuestion}
            onUpdateQuestion={updateQuestion}
            onUpdateOption={updateOption}
          />
        </Box>

        <Paper
          elevation={0}
          sx={{
            mt: 1.3,
            p: 1.2,
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
            gap: 1,
            border: "1px solid rgba(36,74,112,.09)",
            borderRadius: "16px",
            boxShadow: "0 10px 24px rgba(18,47,77,.04)",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={0.8}>
            <CalendarMonthRounded sx={{ color: "#B78430" }} />
            <Box>
              <Typography sx={{ fontSize: "11px", fontWeight: 900 }}>
                راجع بيانات الاختبار قبل الحفظ
              </Typography>
              <Typography sx={{ color: "#708198", fontSize: "9px" }}>
                سيظهر الاختبار للفصول المحددة وفق تاريخ البداية والنهاية.
              </Typography>
            </Box>
          </Stack>

          <Stack direction={{ xs: "column", sm: "row" }} gap={0.7}>
            <Button
              type="button"
              onClick={() => navigate("/teacher/exams")}
              variant="text"
              sx={{ color: "#708198", fontSize: "10px", fontWeight: 800 }}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={submitDisabled}
              variant="contained"
              startIcon={
                saving ? (
                  <CircularProgress size={15} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              sx={{
                minHeight: 42,
                px: 2.3,
                color: "#122F4D",
                backgroundColor: "#F2D792",
                borderRadius: "11px",
                boxShadow: "none",
                fontSize: "10px",
                fontWeight: 900,
                textTransform: "none",
                "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
                "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
              }}
            >
              {saving
                ? "جارٍ الحفظ"
                : isEdit
                  ? "حفظ التعديلات"
                  : "إنشاء الاختبار"}
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
};

export default ExamBuilderPage;
