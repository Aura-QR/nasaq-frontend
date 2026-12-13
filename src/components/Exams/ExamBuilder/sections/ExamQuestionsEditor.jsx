import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Paper,
  Radio,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  MenuBookRounded,
  RadioButtonCheckedRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import QuestionMarksSummary from "@/components/ExamQuestions/QuestionMarksSummary";
import QuestionTypeFields from "@/components/ExamQuestions/QuestionTypeFields";
import { FIELD_SX } from "../examBuilder.logic";
import { SectionTitle } from "./ExamMetadataAndClasses";
import { colorTokens } from "../../../../utils/theme/colorTokens.js";

const ExamQuestionsEditor = ({
  questions,
  validationErrors,
  marksSummaryGrade,
  onQuestionsChange,
  onAddQuestionCard,
  onDuplicateQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
  onUpdateOption,
}) => (
  <Paper
    elevation={0}
    sx={{
      p: { xs: 1.5, md: 1.8 },
      border: "1px solid rgba(36,74,112,.09)",
      borderRadius: "18px",
      boxShadow: "0 12px 28px rgba(18,47,77,.05)",
    }}
  >
    <SectionTitle
      icon={<MenuBookRounded />}
      title="أسئلة الاختبار"
      description="أضف السؤال والاختيارات وحدد الإجابة الصحيحة."
      endContent={
        <Button
          type="button"
          onClick={onAddQuestionCard}
          variant="outlined"
          startIcon={<AddRounded />}
          sx={{
            minHeight: 38,
            borderRadius: "10px",
            color: colorTokens.navy,
            borderColor: "rgba(36,74,112,.25)",
            fontSize: "10px",
            fontWeight: 800,
            textTransform: "none",
            "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
          }}
        >
          إضافة سؤال
        </Button>
      }
    />

    <Divider sx={{ my: 1.5, borderColor: "rgba(36,74,112,.07)" }} />

    {validationErrors.questions && (
      <Alert severity="error" sx={{ mb: 1.2, borderRadius: "12px" }}>
        بعض الأسئلة غير مكتملة. راجع نص السؤال والاختيارات والإجابة الصحيحة.
      </Alert>
    )}

    <Stack spacing={1.2}>
      {questions.map((question, questionIndex) => {
        const questionError = validationErrors.questions?.[questionIndex] || {};

        return (
          <Paper
            key={question.localId}
            elevation={0}
            sx={{
              overflow: "hidden",
              border: Object.keys(questionError).length
                ? "1px solid rgba(211,47,47,.32)"
                : "1px solid rgba(36,74,112,.09)",
              borderRadius: "16px",
            }}
          >
            <Box
              sx={{
                height: 4,
                backgroundColor: Object.keys(questionError).length
                  ? "#D32F2F"
                  : colorTokens.navy,
              }}
            />

            <Box sx={{ p: { xs: 1.2, md: 1.5 } }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
              >
                <Stack direction="row" alignItems="center" spacing={0.8}>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      display: "grid",
                      placeItems: "center",
                      color: "#fff",
                      backgroundColor: colorTokens.navy,
                      borderRadius: "10px",
                      fontSize: "11px",
                      fontWeight: 900,
                    }}
                  >
                    {questionIndex + 1}
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: "12px", fontWeight: 900 }}>
                      السؤال {questionIndex + 1}
                    </Typography>
                    <Typography sx={{ color: "#708198", fontSize: "9px" }}>
                      اختر الإجابة الصحيحة من الدائرة بجوار الاختيار.
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={0.3}>
                  <Tooltip title="نسخ السؤال">
                    <IconButton
                      type="button"
                      onClick={() => onDuplicateQuestion(questionIndex)}
                      size="small"
                      sx={{ color: colorTokens.navy }}
                    >
                      <ContentCopyRounded fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="حذف السؤال">
                    <IconButton
                      type="button"
                      onClick={() => onRemoveQuestion(questionIndex)}
                      size="small"
                      sx={{ color: "#C94848" }}
                    >
                      <DeleteOutlineRounded fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>

              <TextField
                multiline
                minRows={2}
                fullWidth
                label="نص السؤال"
                value={question.question}
                onChange={(event) =>
                  onUpdateQuestion(questionIndex, {
                    question: event.target.value,
                  })
                }
                error={Boolean(questionError.question)}
                helperText={questionError.question}
                sx={{ ...FIELD_SX, mt: 1.2 }}
              />

              <QuestionTypeFields
                question={question}
                onChange={(patch) => onUpdateQuestion(questionIndex, patch)}
              />

              {(question.type || "mcq") === "mcq" && (
                <Box
                  sx={{
                    mt: 1.1,
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 0.9,
                  }}
                >
                  {question.options.map((option, optionIndex) => {
                    const checked =
                      Boolean(option.trim()) &&
                      question.correctAnswer === option;

                    return (
                      <Stack
                        key={`${question.localId}-option-${optionIndex}`}
                        direction="row"
                        alignItems="center"
                        spacing={0.2}
                      >
                        <Radio
                          checked={checked}
                          disabled={!option.trim()}
                          onChange={() =>
                            onUpdateQuestion(questionIndex, {
                              correctAnswer: option,
                            })
                          }
                          sx={{
                            color: "#B78430",
                            "&.Mui-checked": { color: "#B78430" },
                          }}
                        />
                        <TextField
                          fullWidth
                          label={`الاختيار ${optionIndex + 1}`}
                          value={option}
                          onChange={(event) =>
                            onUpdateOption(
                              questionIndex,
                              optionIndex,
                              event.target.value
                            )
                          }
                          sx={FIELD_SX}
                        />
                      </Stack>
                    );
                  })}
                </Box>
              )}

              {(questionError.options || questionError.correctAnswer) && (
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  sx={{ mt: 0.8 }}
                >
                  <WarningAmberRounded
                    sx={{ color: "#D32F2F", fontSize: 16 }}
                  />
                  <Typography sx={{ color: "#D32F2F", fontSize: "9.5px" }}>
                    {questionError.options || questionError.correctAnswer}
                  </Typography>
                </Stack>
              )}

              {question.correctAnswer && !questionError.correctAnswer && (
                <Chip
                  icon={<RadioButtonCheckedRounded />}
                  label={`الإجابة الصحيحة: ${question.correctAnswer}`}
                  size="small"
                  sx={{
                    mt: 1,
                    color: "#237449",
                    backgroundColor: "rgba(116,201,154,.14)",
                    fontSize: "9px",
                    fontWeight: 800,
                    "& .MuiChip-icon": { color: "inherit", fontSize: 15 },
                  }}
                />
              )}
            </Box>
          </Paper>
        );
      })}
    </Stack>

    <QuestionMarksSummary
      questions={questions}
      grade={marksSummaryGrade}
      onChange={onQuestionsChange}
    />

    <Button
      type="button"
      onClick={onAddQuestionCard}
      fullWidth
      variant="outlined"
      startIcon={<AddRounded />}
      sx={{
        mt: 1.3,
        minHeight: 46,
        borderStyle: "dashed",
        borderRadius: "12px",
        color: "#B78430",
        borderColor: "rgba(183,132,48,.38)",
        backgroundColor: "rgba(251,240,216,.28)",
        fontSize: "10px",
        fontWeight: 900,
        textTransform: "none",
        "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
      }}
    >
      إضافة سؤال آخر
    </Button>
  </Paper>
);

export default ExamQuestionsEditor;
