import {
  AddRounded,
  CalendarMonthRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  FactCheckRounded,
  MenuBookRounded,
  UploadFileRounded,
  RefreshRounded,
  SaveRounded,
  SchoolRounded,
  SearchOffRounded,
  SearchRounded,
} from "@mui/icons-material";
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
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import Container from "@/components/Container/Container";
import usePermissions from "@/utils/hooks/usePermissions";
import useGradingSystem from "@/utils/hooks/useGradingSystem";

import {
  getAcademicYearsRaw,
  getActiveAcademicYearRaw,
} from "@/APIs/school/academicYears";
import { getGradeLevelsRaw } from "@/APIs/school/gradeLevels";
import { getLecturesFeasibilityRaw } from "@/APIs/school/lectures";
import { importSubjectOfferingPlanRaw } from "@/APIs/school/subjectOfferings";
import { getSubjectsListRaw, getSubjectsRaw } from "@/APIs/school/subjects";
import {
  copyTermsFromYearRaw,
  getTermsByYearRaw,
} from "@/APIs/school/terms";
import {
  SLOT_PREFERENCES,
  normalizePreference,
  planRowChanged,
  preferenceMeta,
} from "@/shared/timetable/slotPreference";
import {
  addSubjectOffering,
  copySubjectOfferingsFromYear,
  deleteSubjectOffering,
  fetchSubjectOfferings,
  saveTeachingPlan,
} from "@/APIs/school/subjectOfferings";
import { fetchStages } from "@/APIs/school/stages";
import { fetchSchoolSettings } from "@/APIs/school/schoolSettings";

const ASSESSMENT_LABELS = {
  continuous: "تقويم مستمر",
  final_exam: "تقويم ختامي",
};

const COLORS = {
  navy: "#122f4d",
  navy2: "#244a70",
  gold: "#b78430",
  goldSoft: "#fbf0d8",
  page: "#fff",
  border: "#ded8cd",
  muted: "#7e8791",
  green: "#16865f",
  red: "#d14343",
  amber: "#b7791f",
};

const idOf = (value) =>
  String(value?._id || value?.id || value || "").trim();

const unwrap = (value) => {
  let current = value;

  for (let index = 0; index < 5; index += 1) {
    if (
      !current ||
      Array.isArray(current) ||
      typeof current !== "object" ||
      !("data" in current)
    ) {
      break;
    }

    current = current.data;
  }

  return current;
};

const LIST_KEYS = [
  "items",
  "results",
  "docs",
  "rows",
  "records",
  "academicYears",
  "years",
  "terms",
  "subjects",
  "gradeLevels",
  "grades",
  "offerings",
  "subjectOfferings",
  "classes",
];

const extractList = (value) => {
  const root = unwrap(value);

  if (Array.isArray(root)) return root;

  if (!root || typeof root !== "object") return [];

  for (const key of LIST_KEYS) {
    if (Array.isArray(root?.[key])) return root[key];
  }

  return [];
};

const extractEntity = (value) => {
  const root = unwrap(value);

  if (!root || Array.isArray(root) || typeof root !== "object") {
    return null;
  }

  const candidates = [
    root.academicYear,
    root.year,
    root.term,
    root.subject,
    root.gradeLevel,
    root,
  ];

  return (
    candidates.find(
      (item) => item && typeof item === "object" && idOf(item)
    ) || null
  );
};


const stageIdOfGrade = (grade) =>
  idOf(
    grade?.stageId && typeof grade.stageId === "object"
      ? grade.stageId
      : grade?.stage && typeof grade.stage === "object"
      ? grade.stage
      : grade?.stageId || grade?.stage
  );

const schoolSettingsOf = (value) => {
  const root = unwrap(value);
  return root?.settings || root || {};
};

const calculateWeeklyCapacityForStage = ({ stage, schoolSettings }) => {
  const schoolBase = Number(schoolSettings?.periodsPerDay);
  const validSchoolBase =
    Number.isFinite(schoolBase) && schoolBase > 0 ? schoolBase : null;

  const rawStagePeriods = Number(stage?.periodsPerDay);
  const stagePeriods =
    stage?.periodsPerDay !== null &&
    stage?.periodsPerDay !== undefined &&
    Number.isFinite(rawStagePeriods) &&
    rawStagePeriods > 0
      ? rawStagePeriods
      : null;

  const workSchedule = Array.isArray(schoolSettings?.workSchedule)
    ? schoolSettings.workSchedule
    : [];

  if (!workSchedule.length) return null;

  const total = workSchedule.reduce((sum, day) => {
    if (day?.isWorkingDay === false) return sum;

    const rawSchoolDay = Number(day?.periodsPerDay);
    const schoolDay =
      Number.isFinite(rawSchoolDay) && rawSchoolDay > 0
        ? rawSchoolDay
        : validSchoolBase;

    if (!schoolDay) return sum;

    // لو المرحلة لا تحمل عدد حصص خاصًا بها فهي تتبع المدرسة كما هي.
    if (!stagePeriods) return sum + schoolDay;

    // اليوم الكامل يأخذ عدد حصص المرحلة، واليوم المختصر يُقاس بنفس النسبة.
    if (!validSchoolBase || schoolDay === validSchoolBase) {
      return sum + stagePeriods;
    }

    const scaled = Math.floor((stagePeriods * schoolDay) / validSchoolBase);
    return sum + Math.max(1, Math.min(stagePeriods, scaled));
  }, 0);

  return total > 0 ? total : null;
};

const getMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const labelOfSubject = (subject) => {
  const name =
    subject?.subjectName ||
    subject?.name ||
    subject?.title ||
    "مادة غير معروفة";
  const code = subject?.subjectCode || subject?.code || "";

  return code ? `${name} - ${code}` : name;
};

const labelOfGrade = (grade) =>
  grade?.name ||
  grade?.gradeName ||
  grade?.title ||
  "صف غير معروف";

const labelOfTerm = (term) =>
  term?.name || term?.termName || term?.title || "ترم غير معروف";

const normalizeCollection = (items, labelGetter) =>
  items
    .map((item) => ({
      ...item,
      _id: idOf(item),
      label: labelGetter(item),
    }))
    .filter((item) => item._id);

const fetchWithFallback = async (requests, fallbackMessage) => {
  let lastError;

  for (const request of requests) {
    try {
      return await request();
    } catch (error) {
      lastError = error;

      if (![400, 404, 405].includes(error?.response?.status)) {
        throw error;
      }
    }
  }

  throw new Error(getMessage(lastError, fallbackMessage));
};

const StatCard = ({ icon, label, value, helper, tone = "blue" }) => {
  const toneMap = {
    blue: { color: COLORS.navy2, bg: "#edf3f8" },
    gold: { color: COLORS.gold, bg: COLORS.goldSoft },
    green: { color: COLORS.green, bg: "#e9f6f0" },
  };
  const selected = toneMap[tone] || toneMap.blue;

  return (
    <Paper
      elevation={0}
      sx={{
        minHeight: 82,
        p: 1.25,
        display: "flex",
        alignItems: "center",
        gap: 0.9,
        border: `1px solid ${COLORS.border}`,
        borderRadius: "15px",
        backgroundColor: "#fff",
        boxShadow: "0 7px 20px rgba(36,74,112,.035)",
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          color: selected.color,
          backgroundColor: selected.bg,
          borderRadius: "11px",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ color: COLORS.muted, fontSize: "8px", fontWeight: 700 }}>
          {label}
        </Typography>
        <Typography sx={{ color: COLORS.navy, fontSize: "19px", fontWeight: 800, lineHeight: 1.2 }}>
          {value}
        </Typography>
        <Typography sx={{ color: "#9ba5af", fontSize: "7.5px", mt: 0.15 }}>
          {helper}
        </Typography>
      </Box>
    </Paper>
  );
};

const SubjectOfferingDialog = ({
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
            <InputLabel id="offering-grade-label">
              الصف الدراسي
            </InputLabel>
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


const TeachingPlanImportDialog = ({
  open,
  termId,
  initialGradeId,
  gradeLevels,
  onClose,
  onImported,
}) => {
  const [gradeLevelId, setGradeLevelId] =
    useState("");
  const [text, setText] = useState("");
  const [preview, setPreview] =
    useState(null);
  const [loading, setLoading] =
    useState(false);
  const [committing, setCommitting] =
    useState(false);

  useEffect(() => {
    if (!open) return;

    setGradeLevelId(
      initialGradeId || ""
    );
    setText("");
    setPreview(null);
  }, [open, initialGradeId]);

  const runImport = async (
    dryRun
  ) => {
    if (!termId) {
      toast.error(
        "اختر الترم أولًا"
      );
      return null;
    }

    if (!gradeLevelId) {
      toast.error(
        "اختر الصف الدراسي أولًا"
      );
      return null;
    }

    if (!text.trim()) {
      toast.error(
        "الصق خطة المواد أولًا"
      );
      return null;
    }

    const setter = dryRun
      ? setLoading
      : setCommitting;

    setter(true);

    try {
      const response = await importSubjectOfferingPlanRaw(
        {
          termId,
          gradeLevelId,
          text: text.trim(),
          dryRun,
          createMissingOfferings: true,
        }
      );

      const payload =
        unwrap(response?.data) || {};

      if (dryRun) {
        setPreview(payload);

        if (
          Number(payload?.errors || 0) >
          0
        ) {
          toast.warning(
            "تمت المعاينة ويوجد سطور تحتاج مراجعة"
          );
        } else {
          toast.success(
            "المعاينة جاهزة — راجع النتائج ثم أكّد الحفظ"
          );
        }
      }

      return payload;
    } catch (error) {
      toast.error(
        getMessage(
          error,
          dryRun
            ? "تعذر معاينة خطة المواد"
            : "تعذر استيراد خطة المواد"
        )
      );

      return null;
    } finally {
      setter(false);
    }
  };

  const handlePreview =
    async () => {
      await runImport(true);
    };

  const handleCommit =
    async () => {
      if (!preview) {
        toast.info(
          "اعمل معاينة للخطة أولًا"
        );
        return;
      }

      if (
        Number(preview?.errors || 0) >
        0
      ) {
        toast.error(
          "صحّح السطور التي بها أخطاء ثم أعد المعاينة قبل الحفظ"
        );
        return;
      }

      const result =
        await runImport(false);

      if (!result) return;

      toast.success(
        `تم استيراد خطة المواد${
          Number(result?.written || 0)
            ? ` — ${result.written} سطر محفوظ`
            : ""
        }`
      );

      await onImported?.({
        gradeLevelId,
        result,
      });

      onClose();
    };

  const rows = Array.isArray(
    preview?.results
  )
    ? preview.results
    : [];

  const previewHasErrors =
    Number(preview?.errors || 0) >
    0;

  const statusMeta = (
    status
  ) => {
    switch (status) {
      case "created":
        return {
          label: "سيتم إنشاء عرض",
          bgcolor:
            "rgba(22,134,95,0.10)",
          color: COLORS.green,
        };

      case "updated":
        return {
          label: "سيتم التحديث",
          bgcolor:
            "rgba(36,74,112,0.09)",
          color: COLORS.navy2,
        };

      case "error":
        return {
          label: "خطأ",
          bgcolor:
            "rgba(209,67,67,0.10)",
          color: COLORS.red,
        };

      default:
        return {
          label:
            status || "نتيجة",
          bgcolor: "#f2f4f6",
          color: COLORS.muted,
        };
    }
  };

  return (
    <Dialog
      open={open}
      onClose={
        loading || committing
          ? undefined
          : onClose
      }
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
          الصق اسم المادة وعدد حصصها
          الأسبوعية. يقبل النظام
          Tab أو | أو , أو ; وكذلك
          كتابة الرقم في نهاية السطر.
          المعاينة لا تحفظ أي شيء.
        </Typography>

        <Stack
          direction={{
            xs: "column",
            sm: "row",
          }}
          gap={1}
          mb={1.2}
        >
          <FormControl
            fullWidth
            size="small"
          >
            <InputLabel>
              الصف الدراسي
            </InputLabel>

            <Select
              label="الصف الدراسي"
              value={gradeLevelId}
              onChange={(event) => {
                setGradeLevelId(
                  event.target.value
                );
                setPreview(null);
              }}
              sx={{
                borderRadius: "11px",
              }}
            >
              {gradeLevels.map(
                (grade) => (
                  <MenuItem
                    key={grade._id}
                    value={grade._id}
                  >
                    {grade.label}
                  </MenuItem>
                )
              )}
            </Select>
          </FormControl>

          <Paper
            elevation={0}
            sx={{
              px: 1.2,
              py: 0.75,
              minWidth: {
                xs: "100%",
                sm: 190,
              },
              border:
                "1px solid rgba(36,74,112,0.08)",
              borderRadius: "11px",
              bgcolor:
                "rgba(36,74,112,0.035)",
            }}
          >
            <Typography
              sx={{
                color: COLORS.muted,
                fontSize: 9,
              }}
            >
              الترم المختار
            </Typography>

            <Typography
              sx={{
                color: COLORS.navy,
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              {termId
                ? "سيتم الاستيراد للترم الحالي"
                : "اختر الترم أولًا"}
            </Typography>
          </Paper>
        </Stack>

        <TextField
          fullWidth
          multiline
          minRows={6}
          maxRows={10}
          label="الصق خطة المواد"
          placeholder={
            "اللغة العربية\t20\nالرياضيات\t18\nالعلوم\t4"
          }
          value={text}
          onChange={(event) => {
            setText(
              event.target.value
            );
            setPreview(null);
          }}
          sx={{
            "& .MuiOutlinedInput-root":
              {
                borderRadius: "13px",
                alignItems:
                  "flex-start",
              },
            "& textarea": {
              fontFamily:
                "inherit",
              fontSize: 13,
              lineHeight: 1.8,
            },
          }}
        />

        {preview ? (
          <Box mt={1.5}>
            <Stack
              direction="row"
              gap={0.7}
              flexWrap="wrap"
              mb={1}
            >
              <Chip
                size="small"
                label={`السطور: ${
                  preview?.totalLines ??
                  rows.length
                }`}
              />
              <Chip
                size="small"
                label={`إجمالي الحصص: ${
                  preview?.totalPeriods ??
                  0
                }`}
              />
              <Chip
                size="small"
                label={`تحديث: ${
                  preview?.updated ?? 0
                }`}
                sx={{
                  bgcolor:
                    "rgba(36,74,112,0.08)",
                  color:
                    COLORS.navy2,
                }}
              />
              <Chip
                size="small"
                label={`إنشاء: ${
                  preview?.created ?? 0
                }`}
                sx={{
                  bgcolor:
                    "rgba(22,134,95,0.09)",
                  color:
                    COLORS.green,
                }}
              />
              <Chip
                size="small"
                label={`أخطاء: ${
                  preview?.errors ?? 0
                }`}
                sx={{
                  bgcolor:
                    previewHasErrors
                      ? "rgba(209,67,67,0.10)"
                      : "rgba(22,134,95,0.08)",
                  color:
                    previewHasErrors
                      ? COLORS.red
                      : COLORS.green,
                }}
              />
            </Stack>

            {previewHasErrors ? (
              <Alert
                severity="warning"
                sx={{
                  mb: 1,
                  borderRadius: "11px",
                }}
              >
                يوجد سطر أو أكثر غير
                صالح. صحّحه ثم أعد
                المعاينة قبل الحفظ.
              </Alert>
            ) : (
              <Alert
                severity="success"
                sx={{
                  mb: 1,
                  borderRadius: "11px",
                }}
              >
                المعاينة سليمة. لم يتم
                حفظ أي تغيير بعد.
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
                rows.map(
                  (row, index) => {
                    const meta =
                      statusMeta(
                        row?.status
                      );

                    return (
                      <Stack
                        key={`import-plan-${
                          row?.line ??
                          index
                        }`}
                        direction={{
                          xs: "column",
                          sm: "row",
                        }}
                        alignItems={{
                          xs: "stretch",
                          sm: "center",
                        }}
                        gap={1}
                        sx={{
                          px: 1.2,
                          py: 0.9,
                          borderBottom:
                            index <
                            rows.length -
                              1
                              ? `1px solid ${COLORS.border}`
                              : "none",
                        }}
                      >
                        <Typography
                          sx={{
                            minWidth: 38,
                            color:
                              COLORS.muted,
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          #{row?.line ??
                            index + 1}
                        </Typography>

                        <Box
                          sx={{
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <Typography
                            sx={{
                              color:
                                COLORS.navy,
                              fontSize: 12,
                              fontWeight: 900,
                            }}
                          >
                            {row?.subjectName ||
                              row?.raw ||
                              "—"}
                          </Typography>

                          {row?.reason ? (
                            <Typography
                              sx={{
                                mt: 0.2,
                                color:
                                  COLORS.red,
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
                                color:
                                  COLORS.muted,
                                fontSize: 9.5,
                              }}
                            >
                              {row?.from !==
                                undefined &&
                              row?.status ===
                                "updated"
                                ? `${row.from} ← ${row.periodsPerWeek} حصة`
                                : `${row?.periodsPerWeek ?? 0} حصة أسبوعيًا`}
                            </Typography>
                          )}
                        </Box>

                        <Chip
                          size="small"
                          label={
                            meta.label
                          }
                          sx={{
                            bgcolor:
                              meta.bgcolor,
                            color:
                              meta.color,
                            fontWeight: 800,
                            fontSize: 9,
                          }}
                        />
                      </Stack>
                    );
                  }
                )
              ) : (
                <Typography
                  sx={{
                    p: 2,
                    textAlign:
                      "center",
                    color:
                      COLORS.muted,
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

      <DialogActions
        sx={{
          px: 3,
          pb: 2.2,
          gap: 0.8,
        }}
      >
        <Button
          variant="contained"
          onClick={handlePreview}
          disabled={
            loading ||
            committing ||
            !termId ||
            !gradeLevelId ||
            !text.trim()
          }
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            bgcolor: COLORS.navy,
            fontWeight: 900,
            boxShadow: "none",
            "&:hover": {
              bgcolor:
                COLORS.navy2,
              boxShadow: "none",
            },
          }}
        >
          {loading ? (
            <CircularProgress
              size={19}
              color="inherit"
            />
          ) : (
            "معاينة الخطة"
          )}
        </Button>

        <Button
          variant="contained"
          onClick={handleCommit}
          disabled={
            committing ||
            loading ||
            !preview ||
            previewHasErrors
          }
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            bgcolor: COLORS.green,
            fontWeight: 900,
            boxShadow: "none",
            "&:hover": {
              bgcolor:
                "#127250",
              boxShadow: "none",
            },
          }}
        >
          {committing ? (
            <CircularProgress
              size={19}
              color="inherit"
            />
          ) : (
            "تأكيد وحفظ"
          )}
        </Button>

        <Button
          variant="outlined"
          onClick={onClose}
          disabled={
            loading || committing
          }
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            borderColor:
              "#d7dde3",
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

const SubjectOfferings = () => {
  const permissions = usePermissions("subjects");
  const isMinistryGrading = useGradingSystem() === "ministry";

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedGradeId = String(searchParams.get("gradeLevelId") || "").trim();
  const requestedTermId = String(searchParams.get("termId") || "").trim();

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingOfferings, setLoadingOfferings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [
    importPlanOpen,
    setImportPlanOpen,
  ] = useState(false);
  const [error, setError] = useState("");

  const [academicYears, setAcademicYears] = useState([]);
  const [activeYear, setActiveYear] = useState(null);
  const [terms, setTerms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [gradeLevels, setGradeLevels] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [planDraft, setPlanDraft] = useState({});

  /*
   * موضع المادة المفضّل في اليوم.
   *
   * المولّد يزن هذا الحقل منذ كُتب، غير أنه لم تكن هناك وسيلة لضبطه، فظلت
   * كل مادة في كل مدرسة على «عادي». وجدول يضع التربية الفنية أول اليوم
   * واللغة العربية آخره جدول صحيح وعديم الفائدة.
   *
   * مفصول عن planDraft لأن الحقلين يُعدَّلان ويُحفظان معًا لكن لكل منهما
   * تحققه الخاص: عدد الحصص رقم له حدود، والتفضيل قيمة من ثلاث.
   */
  const [preferenceDraft, setPreferenceDraft] = useState({});

  /*
   * نوع التقويم لهذا الصف (نظام الوزارة). القيمة الفارغة تعني «حسب المادة».
   * الوزارة تحدده لكل صف لا لكل مادة: لغتي تقويم مستمر في الأول الابتدائي
   * وتقويم ختامي في صفوف لاحقة. يحفظه الخادم على كل ترمات السنة للصف نفسه.
   */
  const [assessmentDraft, setAssessmentDraft] = useState({});
  const [slotsPerWeek, setSlotsPerWeek] = useState(null);
  const [capacityByGrade, setCapacityByGrade] = useState({});

  const [selectedYearId, setSelectedYearId] = useState("");
  const [selectedTermId, setSelectedTermId] = useState("");
  const [selectedGradeId, setSelectedGradeId] = useState(requestedGradeId);
  const [search, setSearch] = useState("");

  const subjectMap = useMemo(
    () => new Map(subjects.map((item) => [item._id, item])),
    [subjects]
  );
  const gradeMap = useMemo(
    () => new Map(gradeLevels.map((item) => [item._id, item])),
    [gradeLevels]
  );
  const termMap = useMemo(
    () => new Map(terms.map((item) => [item._id, item])),
    [terms]
  );

  const fetchTermsForYear = useCallback(async (yearId) => {
    if (!yearId) return [];

    const response =
      await getTermsByYearRaw(yearId);

    return normalizeCollection(
      extractList(response?.data),
      labelOfTerm
    ).sort((a, b) => Number(a?.order || 0) - Number(b?.order || 0));
  }, []);

  const loadTerms = useCallback(async (yearId) => {
    if (!yearId) {
      setTerms([]);
      setSelectedTermId("");
      return [];
    }

    const normalized = await fetchTermsForYear(yearId);

    setTerms(normalized);

    const activeTerm =
      normalized.find((item) => item?.status === "active") ||
      normalized[0] ||
      null;

    setSelectedTermId((current) => {
      if (normalized.some((item) => item._id === current)) {
        return current;
      }

      if (requestedTermId && normalized.some((item) => item._id === requestedTermId)) {
        return requestedTermId;
      }

      return activeTerm?._id || "";
    });

    return normalized;
  }, [fetchTermsForYear, requestedTermId]);

  const loadInitial = useCallback(async () => {
    setLoadingInitial(true);
    setError("");

    try {
      const [yearsResponse, activeResponse, subjectsResponse, gradesResponse] =
        await Promise.all([
          getAcademicYearsRaw(),
          getActiveAcademicYearRaw().catch(() => null),
          fetchWithFallback(
            [
              () => getSubjectsListRaw(),
              () => getSubjectsRaw({ page: 1, limit: 500 }),
            ],
            "تعذر تحميل المواد"
          ),
          getGradeLevelsRaw({ page: 1, limit: 500 }),
        ]);

      const years = normalizeCollection(
        extractList(yearsResponse?.data),
        (item) => item?.name || "سنة دراسية"
      );
      const loadedSubjects = normalizeCollection(
        extractList(subjectsResponse?.data),
        labelOfSubject
      );
      const loadedGrades = normalizeCollection(
        extractList(gradesResponse?.data),
        labelOfGrade
      ).sort((a, b) => Number(a?.order || 0) - Number(b?.order || 0));

      const activeFromEndpoint = activeResponse
        ? extractEntity(activeResponse?.data)
        : null;
      const active =
        activeFromEndpoint ||
        years.find((item) => item?.status === "active") ||
        years[0] ||
        null;

      setAcademicYears(years);
      setActiveYear(active);
      setSubjects(loadedSubjects);
      setGradeLevels(loadedGrades);
      setSelectedGradeId((current) => {
        if (loadedGrades.some((item) => item._id === current)) {
          return current;
        }

        return loadedGrades.some((item) => item._id === requestedGradeId)
          ? requestedGradeId
          : "";
      });
      setSelectedYearId(active?._id || "");

      if (active?._id) {
        await loadTerms(active._id);
      }
    } catch (requestError) {
      const message = getMessage(requestError, "تعذر تحميل بيانات عروض المواد");
      setError(message);
      toast.error(message);
    } finally {
      setLoadingInitial(false);
    }
  }, [loadTerms, requestedGradeId]);

  const loadOfferings = useCallback(async () => {
    if (!selectedTermId) {
      setOfferings([]);
      setPlanDraft({});
      setPreferenceDraft({});
      return;
    }

    setLoadingOfferings(true);
    setError("");

    const result = await fetchSubjectOfferings({
      termId: selectedTermId,
      gradeLevelId: selectedGradeId || undefined,
    });

    if (result?.status === false) {
      setOfferings([]);
      setError(result?.message || "تعذر تحميل عروض المواد");
      setLoadingOfferings(false);
      return;
    }

    const loadedOfferings = extractList(result?.data);

    setOfferings(loadedOfferings);
    setPlanDraft(
      Object.fromEntries(
        loadedOfferings
          .map((item) => {
            const offeringId = idOf(item);
            const rawValue = Number(item?.periodsPerWeek ?? 0);
            const periodsPerWeek = Number.isFinite(rawValue) ? rawValue : 0;

            return offeringId ? [offeringId, periodsPerWeek] : null;
          })
          .filter(Boolean)
      )
    );
    setPreferenceDraft(
      Object.fromEntries(
        loadedOfferings
          .map((item) => {
            const offeringId = idOf(item);
            return offeringId
              ? [offeringId, normalizePreference(item?.slotPreference)]
              : null;
          })
          .filter(Boolean)
      )
    );
    setAssessmentDraft(
      Object.fromEntries(
        loadedOfferings
          .map((item) => {
            const offeringId = idOf(item);
            return offeringId ? [offeringId, item?.assessmentType || ""] : null;
          })
          .filter(Boolean)
      )
    );
    setLoadingOfferings(false);
  }, [selectedGradeId, selectedTermId]);

  const loadPlanCapacity = useCallback(async () => {
    if (!selectedTermId) {
      setSlotsPerWeek(null);
      setCapacityByGrade({});
      return;
    }

    try {
      /*
       * عروض المواد تخص الصف الدراسي، وليست فصلًا بعينه.
       * لذلك نحدد مرحلة الصف ثم نحسب سعتها الأسبوعية من إعداد المرحلة،
       * مع الرجوع لإعداد المدرسة فقط عندما تكون periodsPerDay للمرحلة null.
       */
      const [stagesResult, settingsResult] = await Promise.all([
        fetchStages(),
        fetchSchoolSettings(),
      ]);

      const stages = extractList(stagesResult?.data ?? stagesResult);
      const schoolSettings = schoolSettingsOf(settingsResult);
      const nextCapacityByGrade = {};

      gradeLevels.forEach((grade) => {
        const gradeId = idOf(grade);
        const stageId = stageIdOfGrade(grade);
        if (!gradeId || !stageId) return;

        const stage = stages.find((item) => idOf(item) === stageId);
        if (!stage) return;

        const weeklyCapacity = calculateWeeklyCapacityForStage({
          stage,
          schoolSettings,
        });

        if (Number.isFinite(weeklyCapacity) && weeklyCapacity > 0) {
          nextCapacityByGrade[gradeId] = weeklyCapacity;
        }
      });

      setCapacityByGrade(nextCapacityByGrade);

      // fallback فقط للشاشات القديمة/البيانات التي لا تحمل ربط الصف بالمرحلة.
      const selectedGradeCapacity = Number(
        nextCapacityByGrade[selectedGradeId]
      );

      if (
        Number.isFinite(selectedGradeCapacity) &&
        selectedGradeCapacity > 0
      ) {
        setSlotsPerWeek(selectedGradeCapacity);
        return;
      }

      const response = await getLecturesFeasibilityRaw({
        termId: selectedTermId,
      });
      const payload = unwrap(response?.data);
      const fallbackCapacity = Number(payload?.slotsPerWeek);
      setSlotsPerWeek(
        Number.isFinite(fallbackCapacity) && fallbackCapacity > 0
          ? fallbackCapacity
          : null
      );
    } catch {
      // السعة مساعدة لعرض الخطة فقط، وفشلها لا يمنع إدارة عروض المواد.
      setSlotsPerWeek(null);
      setCapacityByGrade({});
    }
  }, [selectedTermId, selectedGradeId, gradeLevels]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (loadingInitial) return;
    loadOfferings();
  }, [loadingInitial, loadOfferings]);

  useEffect(() => {
    if (loadingInitial) return;
    loadPlanCapacity();
  }, [loadingInitial, loadPlanCapacity]);

  const normalizedOfferings = useMemo(
    () =>
      offerings
        .map((item) => {
          const subjectValue = item?.subjectId || item?.subject;
          const gradeValue = item?.gradeLevelId || item?.gradeLevel;
          const termValue = item?.termId || item?.term;

          const subjectId = idOf(subjectValue);
          const gradeLevelId = idOf(gradeValue);
          const termId = idOf(termValue);

          const subject =
            (subjectValue && typeof subjectValue === "object"
              ? subjectValue
              : null) || subjectMap.get(subjectId);
          const grade =
            (gradeValue && typeof gradeValue === "object"
              ? gradeValue
              : null) || gradeMap.get(gradeLevelId);
          const term =
            (termValue && typeof termValue === "object"
              ? termValue
              : null) || termMap.get(termId);

          return {
            raw: item,
            id: idOf(item),
            subjectId,
            gradeLevelId,
            termId,
            subjectLabel: labelOfSubject(subject || {}),
            subjectCode:
              subject?.subjectCode || subject?.code || item?.subjectCode || "",
            gradeLabel: labelOfGrade(grade || {}),
            termLabel: labelOfTerm(term || {}),
            periodsPerWeek: Number.isFinite(Number(item?.periodsPerWeek))
              ? Number(item?.periodsPerWeek)
              : 0,
            slotPreference: normalizePreference(item?.slotPreference),
            assessmentType: item?.assessmentType || "",
            subjectAssessmentType: subject?.assessmentType || "",
            isActivity: Boolean(subject?.isActivity),
          };
        })
        .filter((item) => item.id),
    [gradeMap, offerings, subjectMap, termMap]
  );

  const visibleOfferings = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return normalizedOfferings.filter((item) => {
      if (
        selectedGradeId &&
        item.gradeLevelId &&
        item.gradeLevelId !== selectedGradeId
      ) {
        return false;
      }

      if (!normalizedSearch) return true;

      return [
        item.subjectLabel,
        item.subjectCode,
        item.gradeLabel,
        item.termLabel,
      ].some((value) =>
        String(value || "").toLowerCase().includes(normalizedSearch)
      );
    });
  }, [normalizedOfferings, search, selectedGradeId]);

  /*
   * الصفوف التي تغيّر فيها شيء — العدد أو التفضيل أو كلاهما.
   *
   * يُرسل الحقلان معًا في كل صف متغيّر: الخادم يكتب ما يصله فقط، غير أن
   * إرسال نصف الصف يعني أن تعديل التفضيل وحده يضيع عدد الحصص من الحساب
   * الذي يعتمد عليه فحص الجاهزية.
   */
  const assessmentChanged = (item) =>
    assessmentDraft[item.id] !== undefined &&
    (assessmentDraft[item.id] || "") !== (item.assessmentType || "");

  const updateAssessment = (offeringId, value) => {
    setAssessmentDraft((current) => ({ ...current, [offeringId]: value || "" }));
  };

  const changedPlanEntries = useMemo(
    () =>
      normalizedOfferings
        .filter((item) => {
          const draftValue = planDraft[item.id];

          if (draftValue === "" || draftValue === undefined) {
            return false;
          }

          return (
            planRowChanged(item, draftValue, preferenceDraft[item.id]) ||
            assessmentChanged(item)
          );
        })
        .map((item) => ({
          subjectOfferingId: item.id,
          periodsPerWeek: Number(planDraft[item.id]),
          slotPreference: normalizePreference(preferenceDraft[item.id]),
          // يُرسل فقط إذا تغيّر: الخادم ينسخه إلى بقية ترمات السنة، فإرساله
          // مع كل تعديل لعدد الحصص قد يعيد ضبط ترم آخر دون قصد.
          ...(assessmentChanged(item)
            ? { assessmentType: assessmentDraft[item.id] || null }
            : {}),
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [normalizedOfferings, planDraft, preferenceDraft, assessmentDraft]
  );

  const hasInvalidPlanValue = useMemo(
    () =>
      normalizedOfferings.some((item) => {
        const value = planDraft[item.id];

        if (value === "" || value === undefined) return true;

        const numericValue = Number(value);

        return (
          !Number.isFinite(numericValue) ||
          numericValue < 0 ||
          numericValue > 20
        );
      }),
    [normalizedOfferings, planDraft]
  );

  const gradePlanTotals = useMemo(() => {
    const totals = new Map();

    normalizedOfferings.forEach((item) => {
      if (!item.gradeLevelId) return;

      const value = Number(
        planDraft[item.id] === "" || planDraft[item.id] === undefined
          ? 0
          : planDraft[item.id]
      );

      const current = totals.get(item.gradeLevelId) || {
        gradeLevelId: item.gradeLevelId,
        gradeLabel: item.gradeLabel,
        total: 0,
      };

      current.total += Number.isFinite(value) ? value : 0;
      totals.set(item.gradeLevelId, current);
    });

    return Array.from(totals.values());
  }, [normalizedOfferings, planDraft]);

  const updatePlanValue = (offeringId, value) => {
    if (value === "") {
      setPlanDraft((current) => ({
        ...current,
        [offeringId]: "",
      }));
      return;
    }

    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) return;

    setPlanDraft((current) => ({
      ...current,
      [offeringId]: Math.max(0, Math.min(20, numericValue)),
    }));
  };

  const updatePreference = (offeringId, value) => {
    setPreferenceDraft((current) => ({
      ...current,
      [offeringId]: normalizePreference(value),
    }));
  };

  const savePlan = async () => {
    if (!changedPlanEntries.length) {
      toast.info("لا توجد تغييرات في خطة التدريس لحفظها");
      return;
    }

    if (hasInvalidPlanValue) {
      toast.error("تأكد أن عدد الحصص الأسبوعية لكل مادة من 0 إلى 20");
      return;
    }

    setSavingPlan(true);

    try {
      const result = await saveTeachingPlan(changedPlanEntries);

      if (result?.status === false) {
        toast.error(result?.message || "تعذر حفظ خطة التدريس");
        return;
      }

      const changedMap = new Map(
        changedPlanEntries.map((entry) => [
          entry.subjectOfferingId,
          entry,
        ])
      );

      setOfferings((current) =>
        current.map((offering) => {
          const offeringId = idOf(offering);
          const saved = changedMap.get(offeringId);

          if (!saved) return offering;

          return {
            ...offering,
            periodsPerWeek: saved.periodsPerWeek,
            slotPreference: saved.slotPreference,
            ...("assessmentType" in saved
              ? { assessmentType: saved.assessmentType }
              : {}),
          };
        })
      );

      toast.success(result?.message || "تم حفظ خطة التدريس بنجاح");
    } catch (requestError) {
      toast.error(getMessage(requestError, "تعذر حفظ خطة التدريس"));
    } finally {
      setSavingPlan(false);
    }
  };

  const statistics = useMemo(
    () => ({
      total: normalizedOfferings.length,
      subjects: new Set(
        normalizedOfferings.map((item) => item.subjectId).filter(Boolean)
      ).size,
      grades: new Set(
        normalizedOfferings.map((item) => item.gradeLevelId).filter(Boolean)
      ).size,
    }),
    [normalizedOfferings]
  );

  const changeYear = async (yearId) => {
    setSelectedYearId(yearId);
    const selected = academicYears.find((item) => item._id === yearId) || null;
    setActiveYear(selected);
    setSelectedGradeId("");
    setOfferings([]);
    setPlanDraft({});
    setPreferenceDraft({});
    setSlotsPerWeek(null);

    try {
      await loadTerms(yearId);
    } catch (requestError) {
      const message = getMessage(requestError, "تعذر تحميل ترمات السنة");
      setError(message);
      toast.error(message);
    }
  };

  const createOffering = async (form) => {
    const moveListToOffering = async () => {
      const filtersChanged =
        form.termId !== selectedTermId ||
        form.gradeLevelId !== selectedGradeId;

      setDialogOpen(false);
      setSearch("");
      setSelectedTermId(form.termId);
      setSelectedGradeId(form.gradeLevelId);

      /*
       * لو الفلاتر اتغيرت، useEffect الخاص بـ loadOfferings
       * هيعمل fetch جديد بعد تحديث الـstate.
       * لو هي نفس الفلاتر، نعمل refresh يدوي فورًا.
       */
      if (!filtersChanged) {
        await loadOfferings();
      }
    };

    const duplicate = normalizedOfferings.some(
      (item) =>
        item.subjectId === form.subjectId &&
        item.gradeLevelId === form.gradeLevelId &&
        item.termId === form.termId
    );

    if (duplicate) {
      toast.info("هذا العرض موجود بالفعل؛ تم فتح مكانه في القائمة");
      await moveListToOffering();
      return;
    }

    setSaving(true);

    try {
      const result = await addSubjectOffering(form);

      if (result?.status === false) {
        const message =
          result?.message ||
          "تعذر إنشاء عرض المادة";

        const isDuplicate =
          /already exists|duplicate|موجود بالفعل/i.test(
            String(message)
          );

        if (isDuplicate) {
          toast.info(
            "عرض المادة موجود بالفعل؛ تم فتح الترم والصف الخاصين به"
          );
          await moveListToOffering();
          return;
        }

        toast.error(message);
        return;
      }

      toast.success("تم إنشاء عرض المادة بنجاح");
      await moveListToOffering();
    } catch (requestError) {
      const message = getMessage(
        requestError,
        "تعذر إنشاء عرض المادة"
      );

      const isDuplicate =
        /already exists|duplicate|موجود بالفعل/i.test(
          String(message)
        );

      if (isDuplicate) {
        toast.info(
          "عرض المادة موجود بالفعل؛ تم فتح الترم والصف الخاصين به"
        );
        await moveListToOffering();
        return;
      }

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const removeOffering = async (item) => {
    const confirmed = window.confirm(
      `هل تريد حذف عرض ${item.subjectLabel} للصف ${item.gradeLabel}؟\nسيُحذف معه جدول الحصص وإسنادات المعلمين المرتبطة به. ولا يمكن الحذف إن وُجدت درجات أو غياب أو تحاضير مرتبطة.`
    );

    if (!confirmed) return;

    setDeletingId(item.id);
    const result = await deleteSubjectOffering(item.id);
    setDeletingId("");

    if (result?.status === false) {
      toast.error(result?.message || "تعذر حذف عرض المادة");
      return;
    }

    toast.success("تم حذف عرض المادة");
    setOfferings((current) =>
      current.filter((offering) => idOf(offering) !== item.id)
    );
    setPlanDraft((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    setPreferenceDraft((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  const copyFromPreviousYear = async () => {
    if (!selectedYearId || academicYears.length < 2) {
      toast.info("لا توجد سنة سابقة متاحة للنسخ");
      return;
    }

    const currentIndex = academicYears.findIndex(
      (item) => item._id === selectedYearId
    );
    const source =
      academicYears[currentIndex + 1] ||
      academicYears.find((item) => item._id !== selectedYearId);

    if (!source?._id || source._id === selectedYearId) {
      toast.info("لا توجد سنة سابقة متاحة للنسخ");
      return;
    }

    let sourceTerms = [];

    try {
      sourceTerms = await fetchTermsForYear(source._id);
    } catch (requestError) {
      toast.error(getMessage(requestError, "تعذر التحقق من ترمات السنة السابقة"));
      return;
    }

    // لا يمكن إنشاء ترمات السنة الجديدة تلقائيًا إذا كانت السنة المصدر نفسها
    // لا تحتوي على ترمات يمكن نسخ هيكلها.
    if (!sourceTerms.length) {
      toast.error(
        `السنة المصدر ${source.label} لا تحتوي على ترمات، لذلك لا يمكن نسخ هيكل الترمات منها.`
      );
      return;
    }

    const targetHasTerms = terms.length > 0;
    const confirmMessage = targetHasTerms
      ? `نسخ عروض المواد من ${source.label} إلى ${activeYear?.label || "السنة الحالية"}؟`
      : `السنة ${activeYear?.label || "الحالية"} لا تحتوي على ترمات. سيتم أولًا نسخ الترمات من ${source.label} ثم نسخ عروض المواد. هل تريد المتابعة؟`;

    const confirmed = window.confirm(confirmMessage);
    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      let targetTerms = terms;

      // لو السنة المستهدفة بدون ترمات، نستخدم endpoint الباك المخصص لنسخ
      // أسماء وهيكل الترمات من السنة السابقة بدل إنشاء تواريخ ثابتة من الفرونت.
      if (!targetHasTerms) {
        toast.info("جاري نسخ ترمات السنة السابقة...");

        await copyTermsFromYearRaw(selectedYearId, source._id);

        targetTerms = await fetchTermsForYear(selectedYearId);

        if (!targetTerms.length) {
          throw new Error("تم طلب نسخ الترمات لكن لم يتم العثور على ترمات في السنة المستهدفة");
        }

        setTerms(targetTerms);

        const activeTargetTerm =
          targetTerms.find((item) => item?.status === "active") ||
          targetTerms[0];

        setSelectedTermId(activeTargetTerm?._id || "");
        setSelectedGradeId("");
      }

      const result = await copySubjectOfferingsFromYear(
        selectedYearId,
        source._id
      );

      if (result?.status === false) {
        toast.error(result?.message || "تعذر نسخ عروض المواد");
        return;
      }

      toast.success(
        targetHasTerms
          ? "تم نسخ عروض المواد بنجاح"
          : "تم نسخ الترمات وعروض المواد بنجاح"
      );

      // لو كان هناك ترم محدد من البداية نحدّث القائمة مباشرة.
      // أما لو أنشأنا الترمات الآن فـ setSelectedTermId سيشغّل loadOfferings تلقائيًا.
      if (targetHasTerms) {
        await loadOfferings();
      } else {
        setOfferings([]);
      }
    } catch (requestError) {
      const message = getMessage(
        requestError,
        "تعذر نسخ ترمات أو عروض المواد من السنة السابقة"
      );
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const dialogDefaults = useMemo(
    () => ({
      subjectId: "",
      gradeLevelId: selectedGradeId || "",
      termId: selectedTermId || terms[0]?._id || "",
    }),
    [selectedGradeId, selectedTermId, terms]
  );

  return (
    <Container>
      <Box dir="rtl" sx={{ pb: 4 }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.7, md: 2.1 },
            border: "1px solid rgba(36,74,112,.08)",
            borderRadius: "18px",
            background:
              "linear-gradient(135deg,rgba(255,252,247,.98),rgba(251,240,216,.44))",
            boxShadow: "0 10px 24px rgba(18,47,77,.06)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.2}
          >
            <Stack direction="row" alignItems="center" gap={1}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  display: "grid",
                  placeItems: "center",
                  color: COLORS.gold,
                  backgroundColor: COLORS.goldSoft,
                  borderRadius: "12px",
                  flexShrink: 0,
                }}
              >
                <MenuBookRounded />
              </Box>

              <Box>
                <Typography
                  component="h1"
                  sx={{
                    color: COLORS.navy,
                    fontSize: { xs: "21px", md: "25px" },
                    fontWeight: 800,
                    lineHeight: 1.2,
                  }}
                >
                  عروض المواد
                </Typography>
                <Typography sx={{ mt: 0.35, color: COLORS.muted, fontSize: "10px" }}>
                  اربط مواد المدرسة بالصفوف الدراسية والترم المناسب
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              gap={0.8}
              alignItems={{ xs: "stretch", sm: "center" }}
              flexWrap="wrap"
            >
              {permissions.add && (
                <Button
                  variant="outlined"
                  startIcon={<UploadFileRounded />}
                  onClick={() => setImportPlanOpen(true)}
                  disabled={!selectedTermId || !gradeLevels.length}
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    borderColor: "rgba(183,132,48,.42)",
                    color: COLORS.gold,
                    fontWeight: 800,
                    bgcolor: "rgba(251,240,216,.34)",
                    whiteSpace: "nowrap",
                    "&:hover": { borderColor: COLORS.gold, bgcolor: COLORS.goldSoft },
                  }}
                >
                  استيراد خطة المواد
                </Button>
              )}

              {permissions.add && (
                <Button
                  variant="outlined"
                  startIcon={<ContentCopyRounded />}
                  onClick={copyFromPreviousYear}
                  disabled={saving || academicYears.length < 2}
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    borderColor: "#d7dde3",
                    color: COLORS.navy,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  نسخ من سنة سابقة
                </Button>
              )}

              {permissions.add && (
                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  onClick={() => setDialogOpen(true)}
                  disabled={!terms.length || !subjects.length || !gradeLevels.length}
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    bgcolor: COLORS.navy,
                    fontWeight: 800,
                    boxShadow: "none",
                    whiteSpace: "nowrap",
                    "&:hover": { bgcolor: COLORS.navy2, boxShadow: "none" },
                  }}
                >
                  إضافة عرض مادة
                </Button>
              )}

              <Button
                variant="text"
                onClick={() => navigate(-1)}
                sx={{ color: COLORS.muted, minWidth: 54, fontWeight: 800 }}
              >
                رجوع
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {error ? (
          <Alert
            severity="warning"
            action={
              <Button color="inherit" size="small" onClick={loadInitial}>
                إعادة المحاولة
              </Button>
            }
            sx={{ mt: 1.25, borderRadius: "14px" }}
          >
            {error}
          </Alert>
        ) : null}

        <Box
          sx={{
            mt: 1.25,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3,minmax(0,1fr))" },
            gap: 1,
          }}
        >
          <StatCard
            icon={<MenuBookRounded />}
            label="إجمالي العروض"
            value={statistics.total}
            helper="العروض المسجلة في الترم المحدد"
          />
          <StatCard
            icon={<SchoolRounded />}
            label="الصفوف المرتبطة"
            value={statistics.grades}
            helper="صفوف لديها مواد مفعلة"
            tone="green"
          />
          <StatCard
            icon={<CalendarMonthRounded />}
            label="المواد المفعلة"
            value={statistics.subjects}
            helper={activeYear?.label || "السنة الدراسية الحالية"}
            tone="gold"
          />
        </Box>

        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            p: 1.2,
            border: `1px solid ${COLORS.border}`,
            borderRadius: "16px",
            backgroundColor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "minmax(260px,2fr) repeat(3,minmax(155px,1fr)) 42px",
              },
              gap: 0.8,
              alignItems: "center",
            }}
          >
            <TextField
              fullWidth
              size="small"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ابحث باسم المادة أو الصف"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded sx={{ color: "#8b98a4" }} />
                  </InputAdornment>
                ),
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "11px", bgcolor: "#fff" } }}
            />

            <FormControl fullWidth size="small">
              <InputLabel>السنة الدراسية</InputLabel>
              <Select
                value={selectedYearId}
                label="السنة الدراسية"
                onChange={(event) => changeYear(event.target.value)}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                {academicYears.map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                    {year.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>الترم</InputLabel>
              <Select
                value={selectedTermId}
                label="الترم"
                onChange={(event) => {
                  setSelectedTermId(event.target.value);
                  setSelectedGradeId("");
                }}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                {terms.map((term) => (
                  <MenuItem key={term._id} value={term._id}>
                    {term.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>الصف الدراسي</InputLabel>
              <Select
                value={selectedGradeId}
                label="الصف الدراسي"
                onChange={(event) => setSelectedGradeId(event.target.value)}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                <MenuItem value="">كل الصفوف</MenuItem>
                {gradeLevels.map((grade) => (
                  <MenuItem key={grade._id} value={grade._id}>
                    {grade.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Tooltip title="تحديث البيانات">
              <span>
                <IconButton
                  onClick={loadOfferings}
                  disabled={loadingOfferings || !selectedTermId}
                  sx={{
                    width: 40,
                    height: 40,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "11px",
                    bgcolor: "#fff",
                  }}
                >
                  <RefreshRounded />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            border: `1px solid ${COLORS.border}`,
            borderRadius: "18px",
            overflow: "hidden",
            bgcolor: "#fff",
          }}
        >
          <Box sx={{ px: 2, py: 1.35 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              alignItems={{ xs: "stretch", md: "center" }}
              justifyContent="space-between"
              gap={1}
            >
              <Box>
                <Typography sx={{ color: COLORS.navy, fontWeight: 900, fontSize: 17 }}>
                  العروض المسجلة
                </Typography>
                <Typography sx={{ color: COLORS.muted, fontSize: 10.5 }}>
                  كل عرض يربط مادة واحدة بصف دراسي وترم
                </Typography>
              </Box>

              <Stack direction="row" alignItems="center" gap={0.8} flexWrap="wrap">
                <Chip
                  label={`${visibleOfferings.length} عرض`}
                  size="small"
                  sx={{ fontWeight: 800, bgcolor: "#eef3f7", color: COLORS.navy }}
                />

                {changedPlanEntries.length ? (
                  <Chip
                    label={`${changedPlanEntries.length} تعديل غير محفوظ`}
                    size="small"
                    sx={{ fontWeight: 800, bgcolor: COLORS.goldSoft, color: COLORS.gold }}
                  />
                ) : null}

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<FactCheckRounded />}
                  onClick={() => navigate("/school/lectures")}
                  disabled={!selectedTermId}
                  sx={{
                    minHeight: 34,
                    borderRadius: "10px",
                    color: COLORS.navy,
                    borderColor: "rgba(36,74,112,.16)",
                    fontWeight: 800,
                  }}
                >
                  فحص قابلية الجدول
                </Button>

                {permissions.edit && (
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={
                      savingPlan ? <CircularProgress size={16} color="inherit" /> : <SaveRounded />
                    }
                    onClick={savePlan}
                    disabled={
                      savingPlan ||
                      loadingOfferings ||
                      !changedPlanEntries.length ||
                      hasInvalidPlanValue
                    }
                    sx={{
                      minHeight: 34,
                      borderRadius: "10px",
                      bgcolor: COLORS.navy,
                      fontWeight: 800,
                      boxShadow: "none",
                      "&:hover": { bgcolor: COLORS.navy2, boxShadow: "none" },
                    }}
                  >
                    حفظ الخطة
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>

          <Divider />

          {!loadingInitial &&
          !loadingOfferings &&
          selectedTermId &&
          gradePlanTotals.length ? (
            <Box
              sx={{
                px: 2,
                py: 1.05,
                bgcolor: "#f8fafc",
                borderBottom: `1px solid ${COLORS.border}`,
              }}
            >
              <Stack direction="row" alignItems="center" gap={0.8} flexWrap="wrap">
                <Typography
                  sx={{ color: COLORS.muted, fontSize: 10.5, fontWeight: 800, ml: 0.5 }}
                >
                  إجمالي الخطة:
                </Typography>

                {gradePlanTotals.map((grade) => {
                  const gradeCapacity = Number(capacityByGrade[grade.gradeLevelId]);
                  const effectiveCapacity =
                    Number.isFinite(gradeCapacity) && gradeCapacity > 0
                      ? gradeCapacity
                      : selectedGradeId && selectedGradeId === grade.gradeLevelId
                      ? Number(slotsPerWeek)
                      : null;
                  const capacityKnown =
                    Number.isFinite(effectiveCapacity) && effectiveCapacity > 0;
                  const missing = capacityKnown
                    ? Math.max(0, effectiveCapacity - grade.total)
                    : 0;
                  const excess = capacityKnown
                    ? Math.max(0, grade.total - effectiveCapacity)
                    : 0;
                  const complete = capacityKnown && missing === 0 && excess === 0;
                  const statusColor = excess
                    ? COLORS.red
                    : complete
                    ? COLORS.green
                    : capacityKnown
                    ? COLORS.amber
                    : COLORS.navy;
                  const statusBackground = excess
                    ? "#fff0f0"
                    : complete
                    ? "#edf8f3"
                    : capacityKnown
                    ? "#fff8e8"
                    : "#eef3f7";
                  const progressValue = capacityKnown
                    ? Math.min(100, Math.max(0, (grade.total / effectiveCapacity) * 100))
                    : 0;
                  const statusText = !capacityKnown
                    ? `${grade.total} حصة أسبوعيًا`
                    : excess
                    ? `تجاوزت السعة بـ ${excess} حصة`
                    : complete
                    ? `الخطة مكتملة (${grade.total} / ${effectiveCapacity})`
                    : `متبقي توزيع ${missing} حصة (${grade.total} / ${effectiveCapacity})`;

                  return (
                    <Box
                      key={grade.gradeLevelId}
                      sx={{
                        minWidth: { xs: "100%", sm: 280 },
                        flex: "1 1 300px",
                        px: 1.15,
                        py: 0.85,
                        borderRadius: "11px",
                        bgcolor: statusBackground,
                        border: `1px solid ${statusColor}22`,
                      }}
                    >
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                      >
                        <Typography
                          sx={{ color: COLORS.navy, fontSize: 10, fontWeight: 900 }}
                        >
                          {grade.gradeLabel}
                        </Typography>
                        <Typography
                          sx={{ color: statusColor, fontSize: 9.5, fontWeight: 900 }}
                        >
                          {statusText}
                        </Typography>
                      </Stack>

                      {capacityKnown ? (
                        <LinearProgress
                          variant="determinate"
                          value={progressValue}
                          sx={{
                            mt: 0.65,
                            height: 6,
                            borderRadius: 99,
                            bgcolor: "rgba(18,47,77,.08)",
                            "& .MuiLinearProgress-bar": {
                              borderRadius: 99,
                              bgcolor: statusColor,
                            },
                          }}
                        />
                      ) : null}
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          ) : null}

          {loadingInitial || loadingOfferings ? (
            <Box
              sx={{
                p: 1.4,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" },
                gap: 1.1,
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <Skeleton key={item} variant="rounded" height={88} sx={{ borderRadius: "14px" }} />
              ))}
            </Box>
          ) : !selectedTermId ? (
            <Box sx={{ py: 8, px: 2, textAlign: "center" }}>
              <CalendarMonthRounded sx={{ fontSize: 44, color: "#c2cad1" }} />
              <Typography sx={{ color: COLORS.navy, fontWeight: 900, mt: 1 }}>
                {terms.length
                  ? "اختر ترمًا لعرض المواد"
                  : "لا توجد ترمات مضافة لهذه السنة الدراسية"}
              </Typography>
              {!terms.length ? (
                <Typography sx={{ color: COLORS.muted, fontSize: 11, mt: 0.5 }}>
                  استخدم «نسخ من سنة سابقة» وسيتم نسخ الترمات أولًا تلقائيًا ثم نسخ عروض المواد.
                </Typography>
              ) : null}
            </Box>
          ) : visibleOfferings.length === 0 ? (
            <Box sx={{ py: 8, px: 2, textAlign: "center" }}>
              <Box
                sx={{
                  width: 58,
                  height: 58,
                  mx: "auto",
                  borderRadius: "16px",
                  display: "grid",
                  placeItems: "center",
                  bgcolor: COLORS.goldSoft,
                  color: COLORS.gold,
                }}
              >
                {search || selectedGradeId ? <SearchOffRounded /> : <MenuBookRounded />}
              </Box>
              <Typography sx={{ color: COLORS.navy, fontWeight: 900, mt: 1.2, fontSize: 16 }}>
                {search || selectedGradeId
                  ? "لا توجد عروض مطابقة"
                  : "لم تتم إضافة عروض مواد لهذا الترم"}
              </Typography>
              <Typography sx={{ color: COLORS.muted, fontSize: 11, mt: 0.4 }}>
                أضف المادة وحدد الصف الدراسي والترم لبدء استخدامها في الإسناد والجدول
              </Typography>
              {!search && !selectedGradeId && permissions.add ? (
                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  onClick={() => setDialogOpen(true)}
                  sx={{
                    mt: 1.8,
                    borderRadius: "11px",
                    bgcolor: COLORS.navy,
                    fontWeight: 800,
                    boxShadow: "none",
                  }}
                >
                  إضافة عرض مادة
                </Button>
              ) : null}
            </Box>
          ) : (
            <Box
              sx={{
                p: 1.4,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" },
                gap: 1.1,
              }}
            >
              {visibleOfferings.map((item) => (
                <Paper
                  key={item.id}
                  elevation={0}
                  sx={{
                    minHeight: 88,
                    p: 1.2,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "14px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 1,
                    bgcolor: "#fff",
                    transition: "border-color .18s ease, box-shadow .18s ease",
                    "&:hover": {
                      borderColor: "#c9c1b6",
                      boxShadow: "0 7px 18px rgba(18,47,77,.045)",
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: "12px",
                      display: "grid",
                      placeItems: "center",
                      bgcolor: COLORS.goldSoft,
                      color: COLORS.gold,
                      flexShrink: 0,
                    }}
                  >
                    <MenuBookRounded />
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      noWrap
                      sx={{ color: COLORS.navy, fontWeight: 900, fontSize: 13.5 }}
                    >
                      {item.subjectLabel}
                    </Typography>

                    <Stack direction="row" gap={0.6} mt={0.55} flexWrap="wrap">
                      <Chip
                        size="small"
                        label={item.gradeLabel}
                        sx={{
                          height: 21,
                          fontSize: 8.5,
                          fontWeight: 700,
                          bgcolor: "#eef3f7",
                          color: COLORS.navy,
                        }}
                      />
                      <Chip
                        size="small"
                        label={item.termLabel}
                        sx={{
                          height: 21,
                          fontSize: 8.5,
                          fontWeight: 700,
                          bgcolor: "#edf6f2",
                          color: COLORS.green,
                        }}
                      />
                    </Stack>
                  </Box>

                  <TextField
                    type="number"
                    size="small"
                    label="الحصص / الأسبوع"
                    value={planDraft[item.id] ?? item.periodsPerWeek ?? 0}
                    onChange={(event) => updatePlanValue(item.id, event.target.value)}
                    inputProps={{ min: 0, max: 20, step: 1, inputMode: "numeric" }}
                    error={
                      planDraft[item.id] === "" ||
                      Number(planDraft[item.id]) < 0 ||
                      Number(planDraft[item.id]) > 20
                    }
                    sx={{
                      width: { xs: 110, sm: 125 },
                      flexShrink: 0,
                      "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#fff" },
                      "& input": {
                        textAlign: "center",
                        fontWeight: 900,
                        color: COLORS.navy,
                        py: 1,
                      },
                      "& .MuiInputLabel-root": { fontSize: 11 },
                    }}
                  />

                  {/*
                    موضع المادة في اليوم. المولّد يرجّحه ولا يلتزم به: مادة
                    أساسية لم يتسع لها الصباح تُجدول متأخرة بدلًا من ألا
                    تُجدول، فلا يمكن لهذا الاختيار أن يجعل الجدول مستحيلًا.
                  */}
                  <TextField
                    select
                    size="small"
                    label="موضعها في اليوم"
                    value={normalizePreference(
                      preferenceDraft[item.id] ?? item.slotPreference
                    )}
                    onChange={(event) =>
                      updatePreference(item.id, event.target.value)
                    }
                    sx={{
                      width: { xs: 132, sm: 148 },
                      flexShrink: 0,
                      "& .MuiOutlinedInput-root": {
                        borderRadius: "10px",
                        bgcolor: preferenceMeta(
                          preferenceDraft[item.id] ?? item.slotPreference
                        ).background,
                      },
                      "& .MuiSelect-select": {
                        fontWeight: 900,
                        fontSize: 11.5,
                        py: 1,
                        color: preferenceMeta(
                          preferenceDraft[item.id] ?? item.slotPreference
                        ).color,
                      },
                      "& .MuiInputLabel-root": { fontSize: 11 },
                    }}
                  >
                    {SLOT_PREFERENCES.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        <Box>
                          <Typography
                            sx={{ fontWeight: 900, fontSize: 12, color: option.color }}
                          >
                            {option.label}
                          </Typography>
                          <Typography sx={{ fontSize: 9.5, color: COLORS.muted }}>
                            {option.hint}
                          </Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </TextField>

                  {/*
                    نوع التقويم لهذا الصف. يظهر للمدارس التي تعمل بنظام درجات
                    الوزارة فقط، ولا يظهر للأنشطة لأنها لا تدخل في السجل.
                  */}
                  {isMinistryGrading && !item.isActivity && (
                    <TextField
                      select
                      size="small"
                      label="نوع التقويم لهذا الصف"
                      value={assessmentDraft[item.id] ?? item.assessmentType ?? ""}
                      onChange={(event) =>
                        updateAssessment(item.id, event.target.value)
                      }
                      SelectProps={{ displayEmpty: true }}
                      InputLabelProps={{ shrink: true }}
                      sx={{
                        width: { xs: "100%", sm: 170 },
                        flexShrink: 0,
                        "& .MuiOutlinedInput-root": {
                          borderRadius: "10px",
                          bgcolor: assessmentChanged(item) ? "#fff8e6" : "#fff",
                        },
                        "& .MuiSelect-select": {
                          fontWeight: 800,
                          fontSize: 11.5,
                          py: 1,
                          color: COLORS.navy,
                        },
                        "& .MuiInputLabel-root": { fontSize: 11 },
                      }}
                    >
                      <MenuItem value="">
                        حسب المادة ({ASSESSMENT_LABELS[item.subjectAssessmentType] || "غير محدد"})
                      </MenuItem>
                      <MenuItem value="continuous">تقويم مستمر (40 + 60)</MenuItem>
                      <MenuItem value="final_exam">تقويم ختامي (40 + 20 + 40)</MenuItem>
                    </TextField>
                  )}

                  {permissions.delete && (
                    <Tooltip title="حذف العرض">
                      <span>
                        <IconButton
                          onClick={() => removeOffering(item)}
                          disabled={deletingId === item.id}
                          sx={{
                            width: 42,
                            height: 42,
                            color: COLORS.red,
                            bgcolor: "#fff2f2",
                            borderRadius: "10px",
                            flexShrink: 0,
                            "&:hover": { bgcolor: "#ffe7e7" },
                          }}
                        >
                          {deletingId === item.id ? (
                            <CircularProgress size={19} color="inherit" />
                          ) : (
                            <DeleteOutlineRounded />
                          )}
                        </IconButton>
                      </span>
                    </Tooltip>
                  )}
                </Paper>
              ))}
            </Box>
          )}
        </Paper>

        <TeachingPlanImportDialog
          open={importPlanOpen}
          termId={selectedTermId}
          initialGradeId={selectedGradeId}
          gradeLevels={gradeLevels}
          onClose={() => setImportPlanOpen(false)}
          onImported={async ({ gradeLevelId }) => {
            setSelectedGradeId(gradeLevelId);
            setSearch("");
            setPlanDraft({});
            setPreferenceDraft({});
            await loadOfferings();
          }}
        />

        <SubjectOfferingDialog
          open={dialogOpen}
          loading={saving}
          subjects={subjects}
          gradeLevels={gradeLevels}
          terms={terms}
          initialValues={dialogDefaults}
          onClose={() => setDialogOpen(false)}
          onSubmit={createOffering}
        />
      </Box>
    </Container>
  );
};

export default SubjectOfferings;
