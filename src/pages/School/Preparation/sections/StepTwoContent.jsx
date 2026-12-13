import {
  AddRounded,
  AttachFileRounded,
  AutoStoriesRounded,
  CheckCircleRounded,
  CloudUploadRounded,
  EditNoteRounded,
  MenuBookRounded,
} from "@mui/icons-material";
import {
  Alert,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ASSIGNMENT_GROUPS,
  getAttachmentLabel,
} from "../structuredPreparation.logic";
import {
  AssignmentCard,
  ChoiceChecklist,
  FieldLabel,
  SectionCard,
  StudentBadge,
} from "./PreparationPrimitives";

const StepTwoContent = ({
  form,
  role,
  editable,
  referenceLists,
  existingFiles,
  attachment,
  onUpdateForm,
  onOpenAssignment,
  onRemoveAssignment,
  onEditAssignment,
  onNavigateAway,
  onAttachmentChange,
}) => (
  <>
    <SectionCard
      title="طرق تنفيذ الدرس"
      subtitle="هذه الخيارات تظهر للمعلم والمشرف فقط."
      icon={<AutoStoriesRounded />}
    >
      <Grid container spacing={1.5}>
        <Grid item xs={12} md={6}>
          <FieldLabel>استراتيجيات التدريس</FieldLabel>
          <ChoiceChecklist
            options={referenceLists.strategies}
            values={form.teachingStrategies}
            disabled={!editable}
            onChange={(value) => onUpdateForm({ teachingStrategies: value })}
            otherValue={form.otherTeachingStrategy}
            onOtherChange={(value) =>
              onUpdateForm({ otherTeachingStrategy: value })
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FieldLabel>الوسائل التعليمية المستخدمة</FieldLabel>
          <ChoiceChecklist
            options={referenceLists.aids}
            values={form.educationalAids}
            disabled={!editable}
            onChange={(value) => onUpdateForm({ educationalAids: value })}
            otherValue={form.otherEducationalAid}
            onOtherChange={(value) =>
              onUpdateForm({ otherEducationalAid: value })
            }
          />
        </Grid>
      </Grid>
    </SectionCard>

    <SectionCard title="إكمال الدرس" icon={<CheckCircleRounded />}>
      <Grid container spacing={1.2}>
        <Grid item xs={12} md={6}>
          <FieldLabel studentVisible>مهارات التفكير</FieldLabel>
          <TextField
            fullWidth
            multiline
            minRows={4}
            disabled={!editable}
            value={form.thinkingSkills}
            onChange={(event) =>
              onUpdateForm({ thinkingSkills: event.target.value })
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FieldLabel studentVisible>إغلاق الدرس</FieldLabel>
          <TextField
            fullWidth
            multiline
            minRows={4}
            disabled={!editable}
            value={form.lessonClosing}
            onChange={(event) =>
              onUpdateForm({ lessonClosing: event.target.value })
            }
          />
        </Grid>
      </Grid>
    </SectionCard>

    <SectionCard
      id="assignments-section"
      title="تكليفات الحصة"
      subtitle="يجب إضافة نوع واحد على الأقل ليكتمل التحضير."
      icon={<MenuBookRounded />}
    >
      <Alert
        severity="info"
        sx={{ mb: 1.2, borderRadius: "12px", fontWeight: 900 }}
      >
        يتعين عليك إضافة إثراء أو واجب أو اختبار أو نشاط واحد على الأقل *
      </Alert>
      <Grid container spacing={1}>
        {ASSIGNMENT_GROUPS.map((group) => (
          <Grid item xs={12} md={6} key={group.key}>
            <Paper
              variant="outlined"
              sx={{ p: 1, borderRadius: "14px", height: "100%" }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                mb={0.8}
              >
                <Stack direction="row" alignItems="center" gap={0.6}>
                  <Typography
                    sx={{
                      color: "var(--color-navy-deep)",
                      fontWeight: 900,
                      fontSize: 12,
                    }}
                  >
                    {group.label}
                  </Typography>
                  <StudentBadge />
                </Stack>
                {editable && (
                  <Button
                    size="small"
                    startIcon={<AddRounded />}
                    onClick={() => onOpenAssignment(group.key)}
                    sx={{ fontWeight: 900, textTransform: "none" }}
                  >
                    إضافة
                  </Button>
                )}
              </Stack>
              <Stack spacing={0.55}>
                {form[group.key].length ? (
                  form[group.key].map((item, index) => (
                    <AssignmentCard
                      key={`${group.key}-${item.id || index}`}
                      item={item}
                      group={group}
                      readOnly={!editable}
                      onRemove={() => onRemoveAssignment(group.key, index)}
                      onEdit={() => {
                        if (item.examId) {
                          onNavigateAway(
                            role === "TEACHER"
                              ? `/teacher/exams/edit/${item.examId}`
                              : `/school/exams/edit/${item.examId}`
                          );
                          return;
                        }

                        if (item.projectId) {
                          onNavigateAway(
                            role === "TEACHER"
                              ? `/teacher/projects`
                              : `/school/projects/edit/${item.projectId}`
                          );
                          return;
                        }

                        onEditAssignment(group.key, index);
                      }}
                      onAnswers={
                        item.examId
                          ? () =>
                              onNavigateAway(
                                role === "TEACHER"
                                  ? `/teacher/grading/exams?examId=${item.examId}`
                                  : `/school/exams/${item.examId}`
                              )
                          : undefined
                      }
                    />
                  ))
                ) : (
                  <Typography
                    sx={{ color: "var(--color-muted)", fontSize: 10.5, py: 1 }}
                  >
                    لا توجد عناصر مضافة
                  </Typography>
                )}
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </SectionCard>

    <SectionCard title="تعليمات المعلم" icon={<EditNoteRounded />}>
      <FieldLabel studentVisible>تعليمات المعلم</FieldLabel>
      <TextField
        fullWidth
        multiline
        minRows={4}
        disabled={!editable}
        value={form.teacherInstructions}
        onChange={(event) =>
          onUpdateForm({ teacherInstructions: event.target.value })
        }
      />
    </SectionCard>

    <SectionCard
      title="مرفقات (اختياري)"
      subtitle="ورقة عمل أو عرض أو ملف مساند. المرفق لا يُحتسب ضمن شروط اكتمال التحضير."
      icon={<AttachFileRounded />}
    >
      {existingFiles.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={0.55} mb={1}>
          {existingFiles.map((file, index) => (
            <Chip
              key={`${getAttachmentLabel(file, index)}-${index}`}
              size="small"
              icon={<AttachFileRounded />}
              label={getAttachmentLabel(file, index)}
              sx={{ maxWidth: 280, fontWeight: 800 }}
            />
          ))}
        </Stack>
      )}

      {editable ? (
        <Button
          component="label"
          variant="outlined"
          startIcon={<CloudUploadRounded />}
          sx={{ fontWeight: 900, textTransform: "none" }}
        >
          {attachment ? attachment.name : "اختيار مرفق"}
          <input hidden type="file" onChange={onAttachmentChange} />
        </Button>
      ) : (
        <Typography sx={{ color: "var(--color-muted)", fontSize: 11 }}>
          {existingFiles.length
            ? "هذه المرفقات مواد مساندة ولا تدخل ضمن شروط الإرسال."
            : "لا توجد مرفقات مساندة لهذا التحضير."}
        </Typography>
      )}
    </SectionCard>
  </>
);

export default StepTwoContent;
