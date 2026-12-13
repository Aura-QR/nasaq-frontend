import {
  AddRounded,
  CloudUploadRounded,
  SaveRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ASSIGNMENT_GROUPS,
  RESOURCE_TYPE_BY_GROUP,
  getName,
  normalizeId,
} from "../structuredPreparation.logic";

export const RevisionRequestDialog = ({
  open,
  reviewing,
  reviewDraft,
  onReviewDraftChange,
  onClose,
  onSubmit,
  variant = "form",
}) => {
  const isView = variant === "view";

  return (
    <Dialog
      open={open}
      onClose={() => !reviewing && onClose()}
      fullWidth
      maxWidth="sm"
      dir={isView ? "rtl" : undefined}
    >
      <DialogTitle sx={{ fontWeight: 900 }}>طلب تعديل التحضير</DialogTitle>
      <DialogContent dividers={!isView}>
        {isView && (
          <Typography
            sx={{ color: "var(--color-muted)", fontSize: 11, mb: 1 }}
          >
            اكتب ملاحظة واضحة للمعلم توضح المطلوب تعديله.
          </Typography>
        )}
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={4}
          label={isView ? undefined : "ملاحظة للمعلم"}
          value={reviewDraft}
          onChange={(event) => onReviewDraftChange(event.target.value)}
          inputProps={{ maxLength: 1000 }}
          placeholder="مثال: يرجى توضيح الأهداف وإضافة نشاط مناسب للدرس"
        />
      </DialogContent>
      <DialogActions>
        <Button
          onClick={onClose}
          disabled={reviewing}
          sx={isView ? { fontWeight: 800, textTransform: "none" } : { fontWeight: 800 }}
        >
          إلغاء
        </Button>
        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={reviewing}
          sx={
            isView
              ? { fontWeight: 900, textTransform: "none" }
              : { fontWeight: 900, bgcolor: "var(--color-gold-dark)" }
          }
        >
          {reviewing ? "جاري الحفظ..." : "إرسال طلب التعديل"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const AddLibraryResourceDialog = ({
  open,
  librarySaving,
  libraryDraft,
  onDraftChange,
  onClose,
  onSave,
}) => (
  <Dialog
    open={open}
    onClose={() => !librarySaving && onClose()}
    fullWidth
    maxWidth="sm"
  >
    <DialogTitle sx={{ fontWeight: 900 }}>
      أضف رابط أو ملف إلى مكتبة المدرسة
    </DialogTitle>
    <DialogContent dividers>
      <Stack spacing={1.1}>
        <TextField
          fullWidth
          size="small"
          label="العنوان"
          value={libraryDraft.title}
          onChange={(event) =>
            onDraftChange((current) => ({
              ...current,
              title: event.target.value,
            }))
          }
        />
        <TextField
          fullWidth
          size="small"
          label="الرابط"
          value={libraryDraft.link}
          disabled={Boolean(libraryDraft.file)}
          onChange={(event) =>
            onDraftChange((current) => ({
              ...current,
              link: event.target.value,
            }))
          }
          placeholder="https://..."
        />
        <Divider>أو</Divider>
        <Button
          component="label"
          variant="outlined"
          startIcon={<CloudUploadRounded />}
          sx={{ fontWeight: 900, textTransform: "none" }}
        >
          {libraryDraft.file ? libraryDraft.file.name : "اختيار ملف"}
          <input
            hidden
            type="file"
            onChange={(event) =>
              onDraftChange((current) => ({
                ...current,
                file: event.target.files?.[0] || null,
                link: "",
              }))
            }
          />
        </Button>
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={librarySaving} onClick={onClose}>
        إلغاء
      </Button>
      <Button
        variant="contained"
        disabled={librarySaving}
        onClick={onSave}
        startIcon={
          librarySaving ? (
            <CircularProgress size={15} color="inherit" />
          ) : (
            <SaveRounded />
          )
        }
      >
        حفظ وإضافة للتحضير
      </Button>
    </DialogActions>
  </Dialog>
);

export const AssignmentDialog = ({
  assignmentDialog,
  assignmentEditIndex,
  assignmentDraft,
  resourceSaving,
  examLoading,
  examOptions,
  projectLoading,
  projectOptions,
  role,
  onDraftChange,
  onClose,
  onAddExistingExam,
  onAddExistingProject,
  onAddCustom,
  onNavigateAway,
}) => (
  <Dialog
    open={Boolean(assignmentDialog)}
    onClose={onClose}
    fullWidth
    maxWidth="sm"
  >
    <DialogTitle sx={{ fontWeight: 900 }}>
      {Number.isInteger(assignmentEditIndex) ? "تعديل" : "إضافة"}{" "}
      {ASSIGNMENT_GROUPS.find((item) => item.key === assignmentDialog)
        ?.singular || "تكليف"}
    </DialogTitle>
    <DialogContent dividers>
      {assignmentDialog === "exams" && (
        <Box mb={1.5}>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontWeight: 900,
              fontSize: 12,
              mb: 0.7,
            }}
          >
            اختبارات موجودة بالفعل
          </Typography>
          {examLoading ? (
            <CircularProgress size={22} />
          ) : examOptions.length ? (
            <Stack spacing={0.5} sx={{ maxHeight: 220, overflowY: "auto" }}>
              {examOptions.map((exam) => (
                <Paper
                  key={normalizeId(exam)}
                  variant="outlined"
                  sx={{ p: 0.8, borderRadius: "11px" }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        noWrap
                        sx={{ fontSize: 11.5, fontWeight: 900 }}
                      >
                        {getName(exam, exam?.examTitle || "اختبار")}
                      </Typography>
                      <Typography
                        sx={{ fontSize: 9.5, color: "var(--color-muted)" }}
                      >
                        {exam?.examType || "اختبار"}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      disabled={resourceSaving}
                      onClick={() => onAddExistingExam(exam)}
                    >
                      استخدام
                    </Button>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Typography sx={{ color: "var(--color-muted)", fontSize: 10.5 }}>
              لا توجد اختبارات سابقة لهذه المادة.
            </Typography>
          )}
          <Button
            size="small"
            startIcon={<AddRounded />}
            onClick={() =>
              onNavigateAway(
                role === "TEACHER" ? "/teacher/exams/add" : "/school/exams/add"
              )
            }
            sx={{ mt: 0.7, fontWeight: 900, textTransform: "none" }}
          >
            إنشاء اختبار جديد
          </Button>
          <Divider sx={{ my: 1.2 }}>أو أضف وصفًا سريعًا</Divider>
        </Box>
      )}
      {assignmentDialog === "activities" && (
        <Box mb={1.5}>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontWeight: 900,
              fontSize: 12,
              mb: 0.7,
            }}
          >
            مشروعات موجودة بالفعل
          </Typography>
          {projectLoading ? (
            <CircularProgress size={22} />
          ) : projectOptions.length ? (
            <Stack spacing={0.5} sx={{ maxHeight: 220, overflowY: "auto" }}>
              {projectOptions.map((project) => (
                <Paper
                  key={normalizeId(project)}
                  variant="outlined"
                  sx={{ p: 0.8, borderRadius: "11px" }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        noWrap
                        sx={{ fontSize: 11.5, fontWeight: 900 }}
                      >
                        {getName(project, "نشاط / مشروع")}
                      </Typography>
                      <Typography
                        sx={{ fontSize: 9.5, color: "var(--color-muted)" }}
                      >
                        نشاط موجود لنفس الحصة والمادة
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      disabled={resourceSaving}
                      onClick={() => onAddExistingProject(project)}
                    >
                      استخدام
                    </Button>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Typography sx={{ color: "var(--color-muted)", fontSize: 10.5 }}>
              لا توجد مشروعات مناسبة لهذه الحصة.
            </Typography>
          )}
          <Button
            size="small"
            startIcon={<AddRounded />}
            onClick={() =>
              onNavigateAway(
                role === "TEACHER"
                  ? "/teacher/projects"
                  : "/school/projects/add"
              )
            }
            sx={{ mt: 0.7, fontWeight: 900, textTransform: "none" }}
          >
            إنشاء مشروع جديد
          </Button>
          <Divider sx={{ my: 1.2 }}>أو أضف نشاطًا سريعًا</Divider>
        </Box>
      )}
      <Stack spacing={1}>
        <TextField
          fullWidth
          size="small"
          label="العنوان"
          value={assignmentDraft.title}
          onChange={(event) =>
            onDraftChange((current) => ({
              ...current,
              title: event.target.value,
            }))
          }
        />
        <TextField
          fullWidth
          size="small"
          multiline
          minRows={
            RESOURCE_TYPE_BY_GROUP[assignmentDialog] === "homework" ? 4 : 2
          }
          required={RESOURCE_TYPE_BY_GROUP[assignmentDialog] === "homework"}
          label={
            RESOURCE_TYPE_BY_GROUP[assignmentDialog] === "homework"
              ? "نص الواجب"
              : "الوصف (اختياري)"
          }
          helperText={
            RESOURCE_TYPE_BY_GROUP[assignmentDialog] === "homework"
              ? "اكتب المطلوب من الطالب كما سيقرؤه"
              : undefined
          }
          value={assignmentDraft.description}
          onChange={(event) =>
            onDraftChange((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
        />
        <Grid container spacing={1}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="البداية"
              InputLabelProps={{ shrink: true }}
              value={assignmentDraft.startDate}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  startDate: event.target.value,
                }))
              }
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="النهاية"
              InputLabelProps={{ shrink: true }}
              value={assignmentDraft.endDate}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  endDate: event.target.value,
                }))
              }
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="الدرجة (اختياري)"
              inputProps={{ min: 0 }}
              value={assignmentDraft.totalGrade}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  totalGrade: event.target.value,
                }))
              }
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="رابط (اختياري)"
              placeholder="https://..."
              value={assignmentDraft.link}
              onChange={(event) =>
                onDraftChange((current) => ({
                  ...current,
                  link: event.target.value,
                }))
              }
            />
          </Grid>
        </Grid>
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={resourceSaving} onClick={onClose}>
        إلغاء
      </Button>
      <Button
        variant="contained"
        disabled={resourceSaving}
        onClick={onAddCustom}
        startIcon={
          resourceSaving ? (
            <CircularProgress size={15} color="inherit" />
          ) : (
            <AddRounded />
          )
        }
      >
        {Number.isInteger(assignmentEditIndex) ? "حفظ" : "إضافة"}
      </Button>
    </DialogActions>
  </Dialog>
);
