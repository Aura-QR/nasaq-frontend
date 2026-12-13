import {
  AddRounded,
  CalendarMonthRounded,
  DeleteOutlineRounded,
  FactCheckRounded,
  MenuBookRounded,
  SaveRounded,
  SearchOffRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  SLOT_PREFERENCES,
  normalizePreference,
  preferenceMeta,
} from "@/shared/timetable/slotPreference";
import {
  ASSESSMENT_LABELS,
  COLORS,
  computeGradeCapacityStatus,
  isAssessmentChanged,
} from "../subjectOfferings.logic";

export const StatCard = ({ icon, label, value, helper, tone = "blue" }) => {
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
        <Typography
          sx={{ color: COLORS.muted, fontSize: "8px", fontWeight: 700 }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            color: COLORS.navy,
            fontSize: "19px",
            fontWeight: 800,
            lineHeight: 1.2,
          }}
        >
          {value}
        </Typography>
        <Typography sx={{ color: "#9ba5af", fontSize: "7.5px", mt: 0.15 }}>
          {helper}
        </Typography>
      </Box>
    </Paper>
  );
};

const SubjectOfferingsList = ({
  loadingInitial,
  loadingOfferings,
  selectedTermId,
  selectedGradeId,
  search,
  terms,
  visibleOfferings,
  changedPlanEntries,
  hasInvalidPlanValue,
  gradePlanTotals,
  capacityByGrade,
  slotsPerWeek,
  planDraft,
  preferenceDraft,
  assessmentDraft,
  isMinistryGrading,
  permissions,
  savingPlan,
  deletingId,
  onNavigateLectures,
  onSavePlan,
  onOpenAddDialog,
  onUpdatePlanValue,
  onUpdatePreference,
  onUpdateAssessment,
  onRemoveOffering,
}) => (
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
          <Typography
            sx={{ color: COLORS.navy, fontWeight: 900, fontSize: 17 }}
          >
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
              sx={{
                fontWeight: 800,
                bgcolor: COLORS.goldSoft,
                color: COLORS.gold,
              }}
            />
          ) : null}

          <Button
            size="small"
            variant="outlined"
            startIcon={<FactCheckRounded />}
            onClick={onNavigateLectures}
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
                savingPlan ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              onClick={onSavePlan}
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
            sx={{
              color: COLORS.muted,
              fontSize: 10.5,
              fontWeight: 800,
              ml: 0.5,
            }}
          >
            إجمالي الخطة:
          </Typography>

          {gradePlanTotals.map((grade) => {
            const {
              capacityKnown,
              statusColor,
              statusBackground,
              progressValue,
              statusText,
            } = computeGradeCapacityStatus(grade, {
              capacityByGrade,
              selectedGradeId,
              slotsPerWeek,
            });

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
          <Skeleton
            key={item}
            variant="rounded"
            height={88}
            sx={{ borderRadius: "14px" }}
          />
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
            استخدم «نسخ من سنة سابقة» وسيتم نسخ الترمات أولًا تلقائيًا ثم نسخ
            عروض المواد.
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
          {search || selectedGradeId ? (
            <SearchOffRounded />
          ) : (
            <MenuBookRounded />
          )}
        </Box>
        <Typography
          sx={{ color: COLORS.navy, fontWeight: 900, mt: 1.2, fontSize: 16 }}
        >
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
            onClick={onOpenAddDialog}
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
              onChange={(event) =>
                onUpdatePlanValue(item.id, event.target.value)
              }
              inputProps={{ min: 0, max: 20, step: 1, inputMode: "numeric" }}
              error={
                planDraft[item.id] === "" ||
                Number(planDraft[item.id]) < 0 ||
                Number(planDraft[item.id]) > 20
              }
              sx={{
                width: { xs: 110, sm: 125 },
                flexShrink: 0,
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  bgcolor: "#fff",
                },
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
                onUpdatePreference(item.id, event.target.value)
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
                      sx={{
                        fontWeight: 900,
                        fontSize: 12,
                        color: option.color,
                      }}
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
                  onUpdateAssessment(item.id, event.target.value)
                }
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                sx={{
                  width: { xs: "100%", sm: 170 },
                  flexShrink: 0,
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    bgcolor: isAssessmentChanged(item, assessmentDraft)
                      ? "#fff8e6"
                      : "#fff",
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
                  حسب المادة (
                  {ASSESSMENT_LABELS[item.subjectAssessmentType] || "غير محدد"})
                </MenuItem>
                <MenuItem value="continuous">تقويم مستمر (40 + 60)</MenuItem>
                <MenuItem value="final_exam">
                  تقويم ختامي (40 + 20 + 40)
                </MenuItem>
              </TextField>
            )}

            {permissions.delete && (
              <Tooltip title="حذف العرض">
                <span>
                  <IconButton
                    onClick={() => onRemoveOffering(item)}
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
);

export default SubjectOfferingsList;
