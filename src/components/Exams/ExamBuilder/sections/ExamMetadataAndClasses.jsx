import {
  Alert,
  Box,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  CheckCircleRounded,
  FactCheckRounded,
  SchoolRounded,
} from "@mui/icons-material";

import {
  EXAM_TYPES,
  FIELD_SX,
  getClassLabel,
  getOfferingLabel,
  normalizeId,
} from "../examBuilder.logic";

export const SectionTitle = ({ icon, title, description, endContent }) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    alignItems={{ xs: "stretch", sm: "center" }}
    justifyContent="space-between"
    gap={1}
  >
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          color: "var(--color-gold-dark, #B78430)",
          backgroundColor: "var(--color-gold-soft, #FBF0D8)",
          borderRadius: "12px",
          "& svg": { fontSize: 21 },
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography
          sx={{
            color: "var(--color-navy-deep, #122F4D)",
            fontSize: "14px",
            fontWeight: 900,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{
            mt: 0.15,
            color: "var(--color-muted, #708198)",
            fontSize: "9.5px",
          }}
        >
          {description}
        </Typography>
      </Box>
    </Stack>

    {endContent}
  </Stack>
);

const ExamMetadataAndClasses = ({
  isTeacherVariant,
  ministry,
  isEdit,
  isMakeupEdit,
  loadingOptions,
  offerings,
  classes,
  lectureClasses,
  subjectOfferingId,
  onSubjectOfferingChange,
  examMaxGrade,
  onExamMaxGradeChange,
  criteriaLoading,
  criteriaChecked,
  criteriaError,
  hasGradesCriteria,
  examType,
  onExamTypeChange,
  enabledExamTypes,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  duration,
  onDurationChange,
  availableClasses,
  classIds,
  onToggleClass,
  validationErrors,
  completedQuestions,
  totalQuestions,
}) => (
  <Stack spacing={1.3} sx={{ position: { lg: "sticky" }, top: 16 }}>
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
        icon={<FactCheckRounded />}
        title="بيانات الاختبار"
        description="البيانات الأساسية وموعد إتاحة الاختبار."
      />

      <Divider sx={{ my: 1.5, borderColor: "rgba(36,74,112,.07)" }} />

      {loadingOptions ? (
        <Box sx={{ minHeight: 210, display: "grid", placeItems: "center" }}>
          <Stack alignItems="center" spacing={1}>
            <CircularProgress size={26} sx={{ color: "#B78430" }} />
            <Typography sx={{ color: "#708198", fontSize: "10px" }}>
              جارٍ تحميل المواد والفصول...
            </Typography>
          </Stack>
        </Box>
      ) : (
        <Stack spacing={1.2}>
          {isMakeupEdit && (
            <Alert severity="info">
              المادة والفصول والنوع والدرجة موروثة من الاختبار الأصلي ولا يمكن
              تعديلها.
            </Alert>
          )}
          <TextField
            select
            label="المادة الدراسية"
            disabled={isMakeupEdit}
            value={subjectOfferingId}
            onChange={(event) => onSubjectOfferingChange(event.target.value)}
            error={Boolean(validationErrors.subjectOfferingId)}
            helperText={validationErrors.subjectOfferingId}
            sx={FIELD_SX}
          >
            <MenuItem value="" disabled>
              اختر المادة
            </MenuItem>
            {offerings.map((offering, index) => (
              <MenuItem
                key={normalizeId(offering)}
                value={normalizeId(offering)}
              >
                {getOfferingLabel(offering, index)}
                {isTeacherVariant &&
                  (() => {
                    // Name the classes, so two subjects with one name can be told apart.
                    const taught = lectureClasses?.get(normalizeId(offering));
                    if (!taught?.size) return null;
                    const names = classes
                      .filter((c) => taught.has(normalizeId(c)))
                      .map((c, i) => getClassLabel(c, i));
                    return names.length ? ` (${names.join("، ")})` : null;
                  })()}
              </MenuItem>
            ))}
          </TextField>

          {ministry && !isEdit && (
            <TextField
              fullWidth
              size="small"
              type="number"
              label="الدرجة العظمى للاختبار"
              value={examMaxGrade}
              inputProps={{ min: 1, max: 100 }}
              onChange={(event) => onExamMaxGradeChange(event.target.value)}
              helperText={
                examType === "final"
                  ? "النهائي افتراضيًا من 40"
                  : "الافتراضي للاختبارات الأخرى 10"
              }
            />
          )}

          {!isMakeupEdit && subjectOfferingId && !ministry && criteriaLoading && (
            <Alert
              severity="info"
              sx={{
                borderRadius: "12px",
                fontSize: "9.5px",
              }}
            >
              جارٍ التحقق من توزيع درجات المادة...
            </Alert>
          )}

          {!isMakeupEdit &&
            subjectOfferingId &&
            !criteriaLoading &&
            !ministry &&
            criteriaChecked &&
            !hasGradesCriteria && (
              <Alert
                severity="warning"
                sx={{
                  borderRadius: "12px",
                  fontSize: "9.5px",
                }}
              >
                لا يوجد توزيع درجات لهذه المادة. يجب على إدارة المدرسة تحديد
                توزيع الدرجات قبل إنشاء الامتحانات.
              </Alert>
            )}

          {!isMakeupEdit &&
            subjectOfferingId &&
            !criteriaLoading &&
            criteriaError && (
              <Alert
                severity="warning"
                sx={{
                  borderRadius: "12px",
                  fontSize: "9.5px",
                }}
              >
                {criteriaError}
              </Alert>
            )}

          <TextField
            select
            label="نوع الاختبار"
            disabled={isMakeupEdit}
            value={examType}
            onChange={(event) => onExamTypeChange(event.target.value)}
            error={Boolean(validationErrors.examType)}
            helperText={validationErrors.examType}
            sx={FIELD_SX}
          >
            {EXAM_TYPES.map((type) => {
              // Ministry: «نهائي» only on a final-exam subject, as on mobile and the server.
              if (
                ministry &&
                !isEdit &&
                type.value === "final" &&
                !enabledExamTypes.has("final")
              ) {
                return null;
              }

              const disabled =
                criteriaChecked &&
                hasGradesCriteria &&
                !enabledExamTypes.has(type.value);

              return (
                <MenuItem
                  key={type.value}
                  value={type.value}
                  disabled={disabled}
                >
                  {type.label}
                  {disabled ? " — غير مفعّل" : ""}
                </MenuItem>
              );
            })}
          </TextField>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1,
            }}
          >
            <TextField
              type="date"
              label="تاريخ البداية"
              value={startDate}
              onChange={(event) => onStartDateChange(event.target.value)}
              error={Boolean(validationErrors.startDate)}
              helperText={validationErrors.startDate}
              InputLabelProps={{ shrink: true }}
              sx={FIELD_SX}
            />

            <TextField
              type="date"
              label="تاريخ النهاية"
              value={endDate}
              onChange={(event) => onEndDateChange(event.target.value)}
              error={Boolean(validationErrors.endDate)}
              helperText={validationErrors.endDate}
              InputLabelProps={{ shrink: true }}
              sx={FIELD_SX}
            />
          </Box>

          <TextField
            type="number"
            label="مدة الاختبار بالدقائق"
            value={duration}
            onChange={(event) => onDurationChange(event.target.value)}
            error={Boolean(validationErrors.duration)}
            helperText={validationErrors.duration}
            inputProps={{ min: 1, step: 1 }}
            sx={FIELD_SX}
          />
        </Stack>
      )}
    </Paper>

    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, md: 1.8 },
        border: "1px solid rgba(36,74,112,.09)",
        borderRadius: "18px",
        boxShadow: "0 12px 28px rgba(18,47,77,.05)",
      }}
    >
      {isTeacherVariant && examType === "final" ? (
        <Alert severity="info" sx={{ borderRadius: "12px" }}>
          يُطبَّق الاختبار النهائي على جميع فصول الصف في هذه المادة.
        </Alert>
      ) : (
        <>
          <SectionTitle
            icon={<SchoolRounded />}
            title="الفصول المستهدفة"
            description={
              isMakeupEdit
                ? "الفصول موروثة من الاختبار الأصلي ولا يمكن تعديلها."
                : "حدد الفصول التي سيظهر لها الاختبار."
            }
            endContent={
              <Chip
                label={`${classIds.length} محدد`}
                size="small"
                sx={{ fontSize: "9px", fontWeight: 800 }}
              />
            }
          />

          <Divider sx={{ my: 1.4, borderColor: "rgba(36,74,112,.07)" }} />

          {!subjectOfferingId ? (
            <Typography
              sx={{
                py: 2,
                color: "#708198",
                fontSize: "10px",
                textAlign: "center",
              }}
            >
              اختر المادة أولًا لعرض الفصول المتاحة.
            </Typography>
          ) : !availableClasses.length ? (
            <Alert severity="info" sx={{ borderRadius: "12px" }}>
              {isTeacherVariant
                ? "لا توجد لك حصص لهذه المادة في الجدول الدراسي، لذا لا يمكن إنشاء اختبار لها. إن كان اسم المادة مكررًا فاختر المادة الأخرى بالاسم نفسه، أو راجع الإدارة لإضافة الحصص."
                : "لا توجد فصول مرتبطة بهذه المادة."}
            </Alert>
          ) : (
            <FormControl error={Boolean(validationErrors.classIds)} fullWidth>
              <Stack spacing={0.7}>
                {availableClasses.map((classEntity, index) => {
                  const classId = normalizeId(classEntity);
                  const checked = classIds.includes(classId);

                  return (
                    <Paper
                      key={classId || index}
                      elevation={0}
                      onClick={() => onToggleClass(classId)}
                      sx={{
                        px: 1.1,
                        py: 0.65,
                        cursor: isMakeupEdit ? "default" : "pointer",
                        border: checked
                          ? "1px solid rgba(183,132,48,.4)"
                          : "1px solid rgba(36,74,112,.08)",
                        borderRadius: "12px",
                        backgroundColor: checked ? "#FBF0D8" : "#fff",
                      }}
                    >
                      <FormControlLabel
                        onClick={(event) => event.stopPropagation()}
                        control={
                          <Checkbox
                            checked={checked}
                            disabled={isMakeupEdit}
                            onChange={() => onToggleClass(classId)}
                            sx={{
                              color: "#B78430",
                              "&.Mui-checked": { color: "#B78430" },
                            }}
                          />
                        }
                        label={
                          <Box>
                            <Typography
                              sx={{ fontSize: "11px", fontWeight: 800 }}
                            >
                              {getClassLabel(classEntity, index)}
                            </Typography>
                            <Typography
                              sx={{ color: "#708198", fontSize: "9px" }}
                            >
                              {isTeacherVariant ? (
                                <>
                                  {classEntity?.studentsCount ??
                                    classEntity?.studentCount ??
                                    (Array.isArray(classEntity?.students)
                                      ? classEntity.students.length
                                      : null) ??
                                    "غير متاح"}{" "}
                                  {classEntity?.studentsCount == null &&
                                  classEntity?.studentCount == null &&
                                  !Array.isArray(classEntity?.students)
                                    ? ""
                                    : "طالب"}
                                </>
                              ) : (
                                <>
                                  {classEntity?.studentsCount ??
                                    classEntity?.studentCount ??
                                    classEntity?.students?.length ??
                                    0}{" "}
                                  طالب
                                </>
                              )}
                            </Typography>
                          </Box>
                        }
                        sx={{ m: 0, width: "100%" }}
                      />
                    </Paper>
                  );
                })}
              </Stack>
              {validationErrors.classIds && (
                <FormHelperText>{validationErrors.classIds}</FormHelperText>
              )}
            </FormControl>
          )}
        </>
      )}
    </Paper>

    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        color: "white",
        borderRadius: "18px",
        background: "linear-gradient(135deg, #173B5E, #2C5C87)",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Box>
          <Typography
            sx={{ color: "#F2D792", fontSize: "10px", fontWeight: 900 }}
          >
            ملخص الاختبار
          </Typography>
          <Typography sx={{ mt: 0.4, fontSize: "23px", fontWeight: 900 }}>
            {completedQuestions} / {totalQuestions}
          </Typography>
          <Typography
            sx={{ color: "rgba(255,255,255,.68)", fontSize: "9px" }}
          >
            أسئلة مكتملة من إجمالي الأسئلة
          </Typography>
        </Box>
        <CheckCircleRounded sx={{ color: "#F2D792", fontSize: 36 }} />
      </Stack>
    </Paper>
  </Stack>
);

export default ExamMetadataAndClasses;
