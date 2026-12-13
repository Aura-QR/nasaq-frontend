import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  CloseRounded,
  EventNoteRounded,
  SaveRounded,
} from "@mui/icons-material";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";
import Loading from "@/components/Loading";
import Questions from "@/pages/School/Exams/Components/Questions";

import { FORM_CARD_SX } from "./examEdit.logic";
import { useExamEdit } from "./useExamEdit";
import {
  GradesCriteriaStatus,
  SectionHeading,
} from "./sections/ExamEditHeaderAndStatus";
import ExamDataInputs from "./sections/ExamDataInputs";

const Edit = () => {
  const {
    register,
    handleSubmit,
    errors,
    setValue,
    watch,
    fields,
    remove,
    addQuestion,
    loading,
    examLoading,
    initializing,
    gradesCriteriaLoading,
    hasGradesCriteria,
    subjectId,
    academicYearId,
    termId,
    canAddCriteria,
    navigate,
    onSubmit,
  } = useExamEdit();

  if (examLoading || initializing) {
    return <Loading />;
  }

  return (
    <Container>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        dir="rtl"
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          pb: 3,
          color: "var(--color-text)",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            px: { xs: 1.25, md: 1.6 },
            py: 1.05,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "16px",
            backgroundColor: "rgba(255,252,247,0.9)",
            boxShadow: "0 8px 20px rgba(18,47,77,0.04)",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            gap={1}
          >
            <Back title="تعديل الاختبار" />

            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "10px",
              }}
            >
              عدّل بيانات الاختبار والفصول والأسئلة ثم احفظ التغييرات.
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={FORM_CARD_SX}>
          <SectionHeading
            icon={<EventNoteRounded />}
            title="تفاصيل الاختبار"
            description="راجع السنة والترم والصف والمادة والنوع والمواعيد والفصول المستهدفة."
          />

          {!initializing && (
            <ExamDataInputs
              register={register}
              errors={errors}
              setValue={setValue}
              watch={watch}
            />
          )}
        </Paper>

        <GradesCriteriaStatus
          loading={gradesCriteriaLoading}
          hasGradesCriteria={hasGradesCriteria}
          subjectId={subjectId}
          academicYearId={academicYearId}
          termId={termId}
          canAddCriteria={canAddCriteria}
          navigate={navigate}
        />

        {hasGradesCriteria === true && (
          <Questions
            fields={fields}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            remove={remove}
            addQuestion={addQuestion}
          />
        )}

        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            px: { xs: 1.25, md: 1.6 },
            py: 1.15,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "16px",
            backgroundColor: "var(--color-cream)",
            boxShadow: "0 10px 24px rgba(18,47,77,0.05)",
          }}
        >
          <Stack direction={{ xs: "column-reverse", sm: "row" }} gap={1}>
            <Button
              type="submit"
              disabled={
                loading ||
                examLoading ||
                initializing ||
                gradesCriteriaLoading ||
                hasGradesCriteria !== true
              }
              variant="contained"
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              sx={{
                width: { xs: "100%", sm: 180 },
                minHeight: 44,
                borderRadius: "12px",
                color: "var(--color-white)",
                background:
                  "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                fontSize: "12px",
                fontWeight: 800,
                textTransform: "none",

                "& .MuiButton-startIcon": {
                  marginLeft: "7px",
                  marginRight: 0,
                },
              }}
            >
              {loading ? "جاري الحفظ..." : "حفظ التغييرات"}
            </Button>

            <Button
              type="button"
              onClick={() => navigate(-1)}
              variant="outlined"
              startIcon={<CloseRounded />}
              sx={{
                width: { xs: "100%", sm: 145 },
                minHeight: 44,
                borderRadius: "12px",
                color: "var(--color-navy)",
                borderColor: "rgba(36,74,112,0.18)",
                fontSize: "12px",
                fontWeight: 800,
                textTransform: "none",

                "& .MuiButton-startIcon": {
                  marginLeft: "7px",
                  marginRight: 0,
                },
              }}
            >
              إلغاء
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
};

export default Edit;
