import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";

import { importSubjectOfferingPlanRaw } from "@/APIs/school/subjectOfferings";
import {
  COLORS,
  getMessage,
  resolveImportRowStatusMeta,
  unwrap,
} from "../subjectOfferings.logic";

export const SubjectOfferingDialog = ({
  open,
  loading,
  subjects,
  gradeLevels,
  terms,
  initialValues,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState({
    subjectId: "",
    gradeLevelId: "",
    termId: "",
  });

  useEffect(() => {
    if (!open) return;

    setForm({
      subjectId: initialValues?.subjectId || "",
      gradeLevelId: initialValues?.gradeLevelId || "",
      termId: initialValues?.termId || "",
    });
  }, [open, initialValues]);

  const valid =
    Boolean(form.subjectId) &&
    Boolean(form.gradeLevelId) &&
    Boolean(form.termId);

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: "18px",
          overflow: "hidden",
          direction: "rtl",
        },
      }}
    >
      <DialogTitle sx={{ px: 3, pt: 2.8, pb: 0.6 }}>
        <Typography
          component="div"
          sx={{
            fontSize: 22,
            fontWeight: 900,
            color: "#111",
          }}
        >
          إضافة عرض مادة
        </Typography>
        <Typography
          component="div"
          sx={{ color: "#555", fontSize: 14, mt: 0.6 }}
        >
          اربط مادة بصف دراسي وترم معين
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ px: 3, pt: "18px !important", pb: 1 }}>
        <Stack spacing={2.1}>
          <FormControl fullWidth>
            <InputLabel id="offering-subject-label">المادة</InputLabel>
            <Select
              labelId="offering-subject-label"
              value={form.subjectId}
              label="المادة"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  subjectId: event.target.value,
                }))
              }
              sx={{ borderRadius: "12px" }}
            >
              {subjects.map((subject) => (
                <MenuItem key={subject._id} value={subject._id}>
                  {subject.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="offering-grade-label">الصف الدراسي</InputLabel>
            <Select
              labelId="offering-grade-label"
              value={form.gradeLevelId}
              label="الصف الدراسي"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  gradeLevelId: event.target.value,
                }))
              }
              sx={{ borderRadius: "12px" }}
            >
              {gradeLevels.map((grade) => (
                <MenuItem key={grade._id} value={grade._id}>
                  {grade.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="offering-term-label">الترم</InputLabel>
            <Select
              labelId="offering-term-label"
              value={form.termId}
              label="الترم"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  termId: event.target.value,
                }))
              }
              sx={{ borderRadius: "12px" }}
            >
              {terms.map((term) => (
                <MenuItem key={term._id} value={term._id}>
                  {term.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          pt: 1.6,
          pb: 2.8,
          gap: 1,
          justifyContent: "flex-start",
        }}
      >
        <Button
          onClick={() => onSubmit(form)}
          disabled={!valid || loading}
          variant="contained"
          sx={{
            minWidth: 150,
            minHeight: 48,
            borderRadius: "12px",
            bgcolor: "#111",
            fontWeight: 800,
            "&:hover": { bgcolor: "#222" },
          }}
        >
          {loading ? (
            <CircularProgress size={21} color="inherit" />
          ) : (
            "إنشاء العرض"
          )}
        </Button>

        <Button
          onClick={onClose}
          disabled={loading}
          variant="outlined"
          sx={{
            minWidth: 88,
            minHeight: 48,
            borderRadius: "12px",
            borderColor: "#d5d8dc",
            color: "#222",
            fontWeight: 700,
          }}
        >
          إلغاء
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const TeachingPlanImportDialog = ({
  open,
  termId,
  initialGradeId,
  gradeLevels,
  onClose,
  onImported,
}) => {
  const [gradeLevelId, setGradeLevelId] = useState("");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    setGradeLevelId(initialGradeId || "");
    setText("");
    setPreview(null);
  }, [open, initialGradeId]);

  const runImport = async (dryRun) => {
    if (!termId) {
      toast.error("اختر الترم أولًا");
      return null;
    }

    if (!gradeLevelId) {
      toast.error("اختر الصف الدراسي أولًا");
      return null;
    }

    if (!text.trim()) {
      toast.error("الصق خطة المواد أولًا");
      return null;
    }

    const setter = dryRun ? setLoading : setCommitting;
    setter(true);

    try {
      const response = await importSubjectOfferingPlanRaw({
        termId,
        gradeLevelId,
        text: text.trim(),
        dryRun,
        createMissingOfferings: true,
      });

      const payload = unwrap(response?.data) || {};

      if (dryRun) {
        setPreview(payload);

        if (Number(payload?.errors || 0) > 0) {
          toast.warning("تمت المعاينة ويوجد سطور تحتاج مراجعة");
        } else {
          toast.success("المعاينة جاهزة — راجع النتائج ثم أكّد الحفظ");
        }
      }

      return payload;
    } catch (error) {
      toast.error(
        getMessage(
          error,
          dryRun ? "تعذر معاينة خطة المواد" : "تعذر استيراد خطة المواد"
        )
      );

      return null;
    } finally {
      setter(false);
    }
  };

  const handlePreview = async () => {
    await runImport(true);
  };

  const handleCommit = async () => {
    if (!preview) {
      toast.info("اعمل معاينة للخطة أولًا");
      return;
    }

    if (Number(preview?.errors || 0) > 0) {
      toast.error("صحّح السطور التي بها أخطاء ثم أعد المعاينة قبل الحفظ");
      return;
    }

    const result = await runImport(false);
    if (!result) return;

    toast.success(
      `تم استيراد خطة المواد${
        Number(result?.written || 0) ? ` — ${result.written} سطر محفوظ` : ""
      }`
    );

    await onImported?.({
      gradeLevelId,
      result,
    });

    onClose();
  };

  const rows = Array.isArray(preview?.results) ? preview.results : [];
  const previewHasErrors = Number(preview?.errors || 0) > 0;

  return (
    <Dialog
      open={open}
      onClose={loading || committing ? undefined : onClose}
      fullWidth
      maxWidth="md"
      dir="rtl"
      PaperProps={{
        sx: {
          borderRadius: "18px",
        },
      }}
    >
      <DialogTitle
        sx={{
          pb: 0.7,
          color: COLORS.navy,
          fontWeight: 900,
          fontSize: 21,
        }}
      >
        استيراد خطة المواد
      </DialogTitle>

      <DialogContent>
        <Typography
          sx={{
            color: COLORS.muted,
            fontSize: 11,
            lineHeight: 1.8,
            mb: 1.4,
          }}
        >
          الصق اسم المادة وعدد حصصها الأسبوعية. يقبل النظام Tab أو | أو , أو ;
          وكذلك كتابة الرقم في نهاية السطر. المعاينة لا تحفظ أي شيء.
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          gap={1}
          mb={1.2}
        >
          <FormControl fullWidth size="small">
            <InputLabel>الصف الدراسي</InputLabel>

            <Select
              label="الصف الدراسي"
              value={gradeLevelId}
              onChange={(event) => {
                setGradeLevelId(event.target.value);
                setPreview(null);
              }}
              sx={{
                borderRadius: "11px",
              }}
            >
              {gradeLevels.map((grade) => (
                <MenuItem key={grade._id} value={grade._id}>
                  {grade.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Paper
            elevation={0}
            sx={{
              px: 1.2,
              py: 0.75,
              minWidth: { xs: "100%", sm: 190 },
              border: "1px solid rgba(36,74,112,0.08)",
              borderRadius: "11px",
              bgcolor: "rgba(36,74,112,0.035)",
            }}
          >
            <Typography sx={{ color: COLORS.muted, fontSize: 9 }}>
              الترم المختار
            </Typography>

            <Typography
              sx={{
                color: COLORS.navy,
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              {termId ? "سيتم الاستيراد للترم الحالي" : "اختر الترم أولًا"}
            </Typography>
          </Paper>
        </Stack>

        <TextField
          fullWidth
          multiline
          minRows={6}
          maxRows={10}
          label="الصق خطة المواد"
          placeholder={"اللغة العربية\t20\nالرياضيات\t18\nالعلوم\t4"}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setPreview(null);
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: "13px",
              alignItems: "flex-start",
            },
            "& textarea": {
              fontFamily: "inherit",
              fontSize: 13,
              lineHeight: 1.8,
            },
          }}
        />

        {preview ? (
          <Box mt={1.5}>
            <Stack direction="row" gap={0.7} flexWrap="wrap" mb={1}>
              <Chip
                size="small"
                label={`السطور: ${preview?.totalLines ?? rows.length}`}
              />
              <Chip
                size="small"
                label={`إجمالي الحصص: ${preview?.totalPeriods ?? 0}`}
              />
              <Chip
                size="small"
                label={`تحديث: ${preview?.updated ?? 0}`}
                sx={{
                  bgcolor: "rgba(36,74,112,0.08)",
                  color: COLORS.navy2,
                }}
              />
              <Chip
                size="small"
                label={`إنشاء: ${preview?.created ?? 0}`}
                sx={{
                  bgcolor: "rgba(22,134,95,0.09)",
                  color: COLORS.green,
                }}
              />
              <Chip
                size="small"
                label={`أخطاء: ${preview?.errors ?? 0}`}
                sx={{
                  bgcolor: previewHasErrors
                    ? "rgba(209,67,67,0.10)"
                    : "rgba(22,134,95,0.08)",
                  color: previewHasErrors ? COLORS.red : COLORS.green,
                }}
              />
            </Stack>

            {previewHasErrors ? (
              <Alert
                severity="warning"
                sx={{ mb: 1, borderRadius: "11px" }}
              >
                يوجد سطر أو أكثر غير صالح. صحّحه ثم أعد المعاينة قبل الحفظ.
              </Alert>
            ) : (
              <Alert
                severity="success"
                sx={{ mb: 1, borderRadius: "11px" }}
              >
                المعاينة سليمة. لم يتم حفظ أي تغيير بعد.
              </Alert>
            )}

            <Paper
              elevation={0}
              sx={{
                border: `1px solid ${COLORS.border}`,
                borderRadius: "12px",
                overflow: "hidden",
                maxHeight: 310,
                overflowY: "auto",
              }}
            >
              {rows.length ? (
                rows.map((row, index) => {
                  const meta = resolveImportRowStatusMeta(row?.status);

                  return (
                    <Stack
                      key={`import-plan-${row?.line ?? index}`}
                      direction={{ xs: "column", sm: "row" }}
                      alignItems={{ xs: "stretch", sm: "center" }}
                      gap={1}
                      sx={{
                        px: 1.2,
                        py: 0.9,
                        borderBottom:
                          index < rows.length - 1
                            ? `1px solid ${COLORS.border}`
                            : "none",
                      }}
                    >
                      <Typography
                        sx={{
                          minWidth: 38,
                          color: COLORS.muted,
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      >
                        #{row?.line ?? index + 1}
                      </Typography>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{
                            color: COLORS.navy,
                            fontSize: 12,
                            fontWeight: 900,
                          }}
                        >
                          {row?.subjectName || row?.raw || "—"}
                        </Typography>

                        {row?.reason ? (
                          <Typography
                            sx={{
                              mt: 0.2,
                              color: COLORS.red,
                              fontSize: 9.5,
                              lineHeight: 1.5,
                            }}
                          >
                            {row.reason}
                          </Typography>
                        ) : (
                          <Typography
                            sx={{
                              mt: 0.2,
                              color: COLORS.muted,
                              fontSize: 9.5,
                            }}
                          >
                            {row?.from !== undefined && row?.status === "updated"
                              ? `${row.from} ← ${row.periodsPerWeek} حصة`
                              : `${row?.periodsPerWeek ?? 0} حصة أسبوعيًا`}
                          </Typography>
                        )}
                      </Box>

                      <Chip
                        size="small"
                        label={meta.label}
                        sx={{
                          bgcolor: meta.bgcolor,
                          color: meta.color,
                          fontWeight: 800,
                          fontSize: 9,
                        }}
                      />
                    </Stack>
                  );
                })
              ) : (
                <Typography
                  sx={{
                    p: 2,
                    textAlign: "center",
                    color: COLORS.muted,
                    fontSize: 11,
                  }}
                >
                  لا توجد نتائج لعرضها
                </Typography>
              )}
            </Paper>
          </Box>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.2, gap: 0.8 }}>
        <Button
          variant="contained"
          onClick={handlePreview}
          disabled={
            loading || committing || !termId || !gradeLevelId || !text.trim()
          }
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            bgcolor: COLORS.navy,
            fontWeight: 900,
            boxShadow: "none",
            "&:hover": {
              bgcolor: COLORS.navy2,
              boxShadow: "none",
            },
          }}
        >
          {loading ? (
            <CircularProgress size={19} color="inherit" />
          ) : (
            "معاينة الخطة"
          )}
        </Button>

        <Button
          variant="contained"
          onClick={handleCommit}
          disabled={committing || loading || !preview || previewHasErrors}
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            bgcolor: COLORS.green,
            fontWeight: 900,
            boxShadow: "none",
            "&:hover": {
              bgcolor: "#127250",
              boxShadow: "none",
            },
          }}
        >
          {committing ? (
            <CircularProgress size={19} color="inherit" />
          ) : (
            "تأكيد وحفظ"
          )}
        </Button>

        <Button
          variant="outlined"
          onClick={onClose}
          disabled={loading || committing}
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            borderColor: "#d7dde3",
            color: COLORS.navy,
            fontWeight: 800,
          }}
        >
          إلغاء
        </Button>
      </DialogActions>
    </Dialog>
  );
};
