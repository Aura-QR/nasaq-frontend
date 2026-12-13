import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  AssessmentRounded,
  CheckBoxOutlineBlankRounded,
  CheckBoxRounded,
  CloseRounded,
  SaveRounded,
  SchoolRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";
import Input from "@/components/Input/Input";
import Loading from "@/components/Loading";
import { getAcademicYearsRaw } from "@/APIs/school/academicYears";
import { getGradeLevelsRaw } from "@/APIs/school/gradeLevels";
import { getSubjectsListRaw, getSubjectsRaw } from "@/APIs/school/subjects";
import { fetchSubjectOfferings } from "@/APIs/school/subjectOfferings";
import { fetchTermsByAcademicYear } from "@/APIs/school/terms";
import {
  addGradesCriteria,
  bulkAddGradesCriteria,
  editGradesCriteria,
  fetchGradesCriteria,
} from "@/APIs/school/gradesCriteria";
import {
  CREATE_DEFAULT_VALUES,
  FORM_CARD_SX,
  buildOfferingCatalogEntries,
  buildWeightsPayload,
  computeMissingGradesSummary,
  ensureCurrentOfferingInCatalog,
  extractList,
  getCriteriaOfferingId,
  getErrorMessage,
  getResponseId,
  idOf,
  isDuplicateCriteriaMessage,
  normalizePayload,
  numberOrZero,
  samePayload,
  toForm,
  totalOf,
  unwrap,
} from "./gradesCriteriaForm.logic";

const loadOfferingCatalog = async ({ sort = false } = {}) => {
  /*
   * The deployed backend does NOT expose GET /subject-offerings.
   * Offerings are listed by term through:
   *   GET /subject-offerings/by-term/:termId
   *
   * Build the catalog from academic years -> terms -> offerings so the
   * grading criteria screen only uses endpoints that actually exist.
   */
  const [subjectsRes, gradesRes, yearsRes] = await Promise.all([
    getSubjectsListRaw().catch(() => getSubjectsRaw({ page: 1, limit: 1000 })),
    getGradeLevelsRaw({ page: 1, limit: 1000 }),
    getAcademicYearsRaw(),
  ]);

  const subjects = extractList(subjectsRes);
  const grades = extractList(gradesRes);
  const years = extractList(yearsRes);

  const termGroups = await Promise.all(
    years.map(async (year) => {
      const yearId = idOf(year);
      if (!yearId) return [];

      const response = await fetchTermsByAcademicYear(yearId);
      if (response?.status === false) return [];

      return extractList(response).map((term) => ({
        ...term,
        __academicYearId: yearId,
      }));
    })
  );

  const terms = termGroups.flat();

  const offeringGroups = await Promise.all(
    terms.map(async (term) => {
      const termId = idOf(term);
      if (!termId) return [];

      const response = await fetchSubjectOfferings({ termId });
      if (response?.status === false) return [];

      return extractList(response).map((offering) => ({
        ...offering,
        __termId: termId,
      }));
    })
  );

  return buildOfferingCatalogEntries({
    rawOfferings: offeringGroups.flat(),
    subjects,
    grades,
    terms,
    years,
    sort,
  });
};

// Which offerings already have a distribution: those cannot take a second one.
const loadCoveredOfferingIds = async () => {
  const response = await fetchGradesCriteria({ page: 1, limit: 1000 });
  return new Set(
    extractList(response).map(getCriteriaOfferingId).filter(Boolean)
  );
};

const SectionHeading = ({ icon, title, description, endContent }) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    alignItems={{ xs: "stretch", sm: "center" }}
    justifyContent="space-between"
    gap={1}
    sx={{ pb: 1.2, mb: 1.35, borderBottom: "1px solid rgba(36,74,112,0.065)" }}
  >
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box
        sx={{
          width: 42,
          height: 42,
          display: "grid",
          placeItems: "center",
          color: "var(--color-gold-dark)",
          backgroundColor: "var(--color-gold-soft)",
          borderRadius: "13px",
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: { xs: 15, md: 17 },
            fontWeight: 900,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{ mt: 0.2, color: "var(--color-muted)", fontSize: 10.5 }}
        >
          {description}
        </Typography>
      </Box>
    </Stack>
    {endContent}
  </Stack>
);

const GradeInputs = ({ register, errors, defaults = null, isEdit = false }) => {
  const fields = [
    ["passingGrade", "درجة النجاح", 50, 0, 100],
    ["final", "درجة الاختبار النهائي", isEdit ? 0 : 100, 0, 100],
    ["activities", "درجة الأنشطة", 0, 0, 100],
    ["projects", "درجة المشاريع", 0, 0, 100],
    ["projectsCount", "عدد المشاريع", 0, 0, undefined],
    ["assignments", "درجة الواجبات", 0, 0, 100],
    ["assignmentsCount", "عدد الواجبات", 0, 0, undefined],
    ["quizzes", "درجة الاختبارات القصيرة", 0, 0, 100],
    ["quizzesCount", "عدد الاختبارات القصيرة", 0, 0, undefined],
  ];

  return (
    <Grid container spacing={{ xs: 1.5, md: 2 }}>
      {fields.map(([name, label, fallback, min, max]) => (
        <Grid item xs={12} sm={6} lg={4} key={name}>
          <Input
            register={register}
            registerName={name}
            error={errors?.[name]?.message}
            label={label}
            type="number"
            defaultValue={defaults?.[name] ?? fallback}
            valueAsNumber
            inputProps={{ min, ...(max !== undefined ? { max } : {}), step: 1 }}
          />
        </Grid>
      ))}
    </Grid>
  );
};

const GradesCriteriaForm = ({
  mode = "create",
  id = "",
  gradesCriteria = null,
  criteriaLoading = false,
}) => {
  const isEdit = mode === "edit";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectAllMissing = !isEdit && searchParams.get("missing") === "1";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm({
    defaultValues: isEdit ? toForm() : CREATE_DEFAULT_VALUES,
  });

  const [defaultValues, setDefaultValues] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [loadingOfferings, setLoadingOfferings] = useState(true);
  const [offeringsError, setOfferingsError] = useState("");
  const [covered, setCovered] = useState(new Set());
  const [selectedIds, setSelectedIds] = useState(() => {
    if (isEdit) return [];
    const preset = searchParams.get("subjectOfferingId");
    return preset ? [preset] : [];
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    register("subjectOfferingId", { required: "اختر عرض المادة" });
  }, [isEdit, register]);

  useEffect(() => {
    if (!isEdit || !gradesCriteria) return;
    const normalized = toForm(gradesCriteria);
    reset(normalized);
    setDefaultValues(normalized);
  }, [isEdit, gradesCriteria, reset]);

  useEffect(() => {
    let active = true;

    (async () => {
      setLoadingOfferings(true);
      if (!isEdit) setOfferingsError("");

      try {
        if (isEdit) {
          const loaded = await loadOfferingCatalog({ sort: false });
          if (!active) return;
          setOfferings(ensureCurrentOfferingInCatalog(loaded, gradesCriteria));
        } else {
          const [loaded, coveredIds] = await Promise.all([
            loadOfferingCatalog({ sort: true }),
            loadCoveredOfferingIds().catch(() => new Set()),
          ]);
          if (!active) return;
          setOfferings(loaded);
          setCovered(coveredIds);
          setSelectedIds((previous) =>
            previous.filter((offeringId) => !coveredIds.has(offeringId))
          );
          if (selectAllMissing) {
            setSelectedIds(
              loaded
                .filter((item) => !coveredIds.has(item.id))
                .map((item) => item.id)
            );
          }
          if (!loaded.length) {
            setOfferingsError("لا توجد عروض مواد. أنشئ عروض المواد أولًا.");
          }
        }
      } catch (error) {
        if (!active) return;
        if (!isEdit) setOfferings([]);
        setOfferingsError(
          error?.response?.data?.message ||
            error?.message ||
            "تعذر تحميل عروض المواد"
        );
      } finally {
        if (active) setLoadingOfferings(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isEdit, gradesCriteria, selectAllMissing]);

  const values = watch();
  const totalGrades = useMemo(() => totalOf(values), [values]);
  const isTotalValid = totalGrades === 100;
  const selectedOfferingId = idOf(watch("subjectOfferingId"));

  const missing = useMemo(
    () => offerings.filter((item) => !covered.has(item.id)),
    [offerings, covered]
  );

  const selected = useMemo(() => {
    const chosen = new Set(selectedIds);
    return offerings.filter((item) => chosen.has(item.id));
  }, [offerings, selectedIds]);

  const missingGrades = useMemo(
    () => computeMissingGradesSummary(missing),
    [missing]
  );

  const toggleGrade = (gradeLabel) => {
    const ids = missing
      .filter((item) => item.gradeLabel === gradeLabel)
      .map((item) => item.id);
    const allIn = ids.every((offeringId) => selectedIds.includes(offeringId));
    setSelectedIds((previous) =>
      allIn
        ? previous.filter((offeringId) => !ids.includes(offeringId))
        : [...new Set([...previous, ...ids])]
    );
  };

  const onSubmit = async (formData) => {
    if (isEdit) {
      const payload = normalizePayload(formData);
      if (!payload.subjectOfferingId) return toast.error("اختر عرض المادة");
      if (!isTotalValid)
        return toast.error("يجب أن يكون مجموع الدرجات 100 درجة");
      if (payload.passingGrade < 0 || payload.passingGrade > 100) {
        return toast.error("درجة النجاح يجب أن تكون من 0 إلى 100");
      }

      if (
        defaultValues &&
        payload.subjectOfferingId !== idOf(defaultValues.subjectOfferingId)
      ) {
        const response = await fetchGradesCriteria({
          subjectOfferingId: payload.subjectOfferingId,
          page: 1,
          limit: 1000,
        });
        const duplicate = extractList(response).find(
          (item) =>
            getCriteriaOfferingId(item) === payload.subjectOfferingId &&
            idOf(item) !== id
        );
        if (duplicate) return toast.info("يوجد توزيع درجات لهذا العرض بالفعل");
      }

      if (defaultValues && samePayload(payload, normalizePayload(defaultValues))) {
        return toast.info("لم تحدث أي بيانات للتعديل");
      }

      setLoading(true);
      try {
        const response = await editGradesCriteria(payload, id);
        if (!response?.status) {
          return toast.error(
            getErrorMessage(response, "حدث خطأ أثناء تعديل توزيع الدرجات")
          );
        }
        toast.success("تم تعديل توزيع الدرجات بنجاح");
        navigate(`/school/gradesCriteria/${id}`);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!selectedIds.length) return toast.error("اختر مادة واحدة على الأقل");
    if (!isTotalValid)
      return toast.error("يجب أن يكون مجموع الدرجات 100 درجة");

    const passingGrade = numberOrZero(formData.passingGrade);
    if (passingGrade < 0 || passingGrade > 100) {
      return toast.error("درجة النجاح يجب أن تكون من 0 إلى 100");
    }

    const weights = buildWeightsPayload(formData);

    setLoading(true);
    try {
      if (selectedIds.length > 1) {
        const response = await bulkAddGradesCriteria({
          ...weights,
          subjectOfferingIds: selectedIds,
        });
        if (response?.status === false) {
          toast.error(
            getErrorMessage(response, "حدث خطأ أثناء إضافة توزيعات الدرجات")
          );
          return;
        }
        const result = unwrap(response) || {};
        toast.success(
          `تم توزيع الدرجات على ${result.created ?? selectedIds.length} مادة`
        );
        if (result.alreadyHad) {
          toast.info(`${result.alreadyHad} مادة لديها توزيع سابق ولم يتغير`);
        }
        navigate("/school/gradesCriteria");
        return;
      }

      const response = await addGradesCriteria({
        ...weights,
        subjectOfferingId: selectedIds[0],
      });
      if (!response?.status) {
        const message = getErrorMessage(
          response,
          "حدث خطأ أثناء إضافة توزيع الدرجات"
        );
        if (isDuplicateCriteriaMessage(message)) {
          toast.info("يوجد توزيع درجات لهذا العرض بالفعل");
        } else {
          toast.error(message);
        }
        return;
      }
      toast.success("تم توزيع درجات المادة بنجاح");
      const createdId = getResponseId(response);
      navigate(
        createdId
          ? `/school/gradesCriteria/${createdId}`
          : "/school/gradesCriteria"
      );
    } finally {
      setLoading(false);
    }
  };

  if (isEdit && (criteriaLoading || !defaultValues)) {
    return <Loading />;
  }

  return (
    <Container>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        dir="rtl"
        sx={{ width: "100%", pb: 3 }}
      >
        <Paper elevation={0} sx={{ ...FORM_CARD_SX, mt: 0 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            gap={1}
          >
            <Back
              title={isEdit ? "تعديل توزيع الدرجات" : "إضافة توزيع درجات"}
            />
            <Typography sx={{ color: "var(--color-muted)", fontSize: 10.5 }}>
              {isEdit
                ? "التوزيع مرتبط بعرض مادة محدد بالصف والترم."
                : "اختر المواد، ثم وزّع 100 درجة."}
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={FORM_CARD_SX}>
          {isEdit ? (
            <>
              <SectionHeading
                icon={<SchoolRounded />}
                title="عرض المادة"
                description="يمكن تغيير العرض إذا لم يكن له توزيع درجات آخر."
              />
              <TextField
                select
                fullWidth
                label="المادة / الصف / الترم / السنة"
                value={selectedOfferingId}
                onChange={(e) =>
                  setValue("subjectOfferingId", e.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                disabled={loadingOfferings || !offerings.length}
                error={Boolean(errors.subjectOfferingId)}
                helperText={
                  errors.subjectOfferingId?.message ||
                  (loadingOfferings
                    ? "جاري تحميل عروض المواد..."
                    : `${offerings.length} عرض متاح`)
                }
              >
                <MenuItem value="">اختر عرض المادة</MenuItem>
                {offerings.map((item) => (
                  <MenuItem value={item.id} key={item.id}>
                    {item.label}
                  </MenuItem>
                ))}
              </TextField>
              {offeringsError && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  {offeringsError}
                </Alert>
              )}
            </>
          ) : (
            <>
              <SectionHeading
                icon={<SchoolRounded />}
                title="المواد"
                description="اختر مادة أو أكثر؛ يُطبّق التوزيع نفسه على كل مادة مختارة، ويمكن تعديل أي مادة لاحقًا بمفردها."
              />
              {!loadingOfferings && offerings.length > 0 && (
                <Alert
                  severity={missing.length ? "warning" : "success"}
                  sx={{ mb: 1.5 }}
                  action={
                    missing.length > 0 && (
                      <Button
                        color="inherit"
                        size="small"
                        sx={{ fontWeight: 800 }}
                        onClick={() =>
                          setSelectedIds(missing.map((item) => item.id))
                        }
                      >
                        اختيار الكل ({missing.length})
                      </Button>
                    )
                  }
                >
                  {missing.length
                    ? `${missing.length} من أصل ${offerings.length} مادة بدون توزيع درجات، ولا يستطيع المعلمون إنشاء اختبارات لها.`
                    : "جميع المواد لديها توزيع درجات."}
                </Alert>
              )}

              {missingGrades.length > 1 && (
                <Stack
                  direction="row"
                  flexWrap="wrap"
                  gap={0.75}
                  sx={{ mb: 1.5 }}
                >
                  {missingGrades.map(([gradeLabel, count]) => {
                    const ids = missing
                      .filter((item) => item.gradeLabel === gradeLabel)
                      .map((item) => item.id);
                    const allIn = ids.every((offeringId) =>
                      selectedIds.includes(offeringId)
                    );
                    return (
                      <Chip
                        key={gradeLabel}
                        clickable
                        onClick={() => toggleGrade(gradeLabel)}
                        label={`${gradeLabel} (${count})`}
                        color={allIn ? "primary" : "default"}
                        variant={allIn ? "filled" : "outlined"}
                        sx={{ fontWeight: 700 }}
                      />
                    );
                  })}
                </Stack>
              )}

              <Autocomplete
                multiple
                disableCloseOnSelect
                options={offerings}
                value={selected}
                onChange={(_, value) =>
                  setSelectedIds(value.map((item) => item.id))
                }
                groupBy={(option) => option.gradeLabel}
                getOptionLabel={(option) => option.label}
                getOptionDisabled={(option) => covered.has(option.id)}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                disabled={loadingOfferings || !offerings.length}
                limitTags={6}
                noOptionsText="لا توجد مواد"
                renderOption={(props, option, { selected: isSelected }) => (
                  <li {...props} key={option.id}>
                    <Checkbox
                      icon={<CheckBoxOutlineBlankRounded fontSize="small" />}
                      checkedIcon={<CheckBoxRounded fontSize="small" />}
                      checked={isSelected}
                      sx={{ ml: 1 }}
                    />
                    {option.label}
                    {covered.has(option.id) && (
                      <Chip
                        size="small"
                        label="لديها توزيع"
                        sx={{ mr: 1, fontSize: 10 }}
                      />
                    )}
                  </li>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="المواد"
                    placeholder={selected.length ? "" : "اختر مادة أو أكثر"}
                    helperText={
                      loadingOfferings
                        ? "جاري تحميل عروض المواد..."
                        : `تم اختيار ${selected.length} مادة — سيُطبّق التوزيع نفسه على جميع المواد المختارة`
                    }
                  />
                )}
              />
              {selected.length > 0 && (
                <Button
                  size="small"
                  onClick={() => setSelectedIds([])}
                  sx={{ mt: 0.5 }}
                >
                  مسح الاختيار
                </Button>
              )}
              {loadingOfferings && (
                <Stack direction="row" gap={1} mt={1}>
                  <CircularProgress size={15} />
                  <Typography sx={{ fontSize: 10 }}>جاري التحميل...</Typography>
                </Stack>
              )}
              {offeringsError && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  {offeringsError}
                </Alert>
              )}
            </>
          )}
        </Paper>

        <Paper elevation={0} sx={FORM_CARD_SX}>
          <SectionHeading
            icon={<AssessmentRounded />}
            title="تفاصيل توزيع الدرجات"
            description="القيم الصفرية مسموحة، لكن مجموع أوزان الدرجات يجب أن يساوي 100."
            endContent={
              <Chip
                label={`${totalGrades} / 100`}
                sx={{
                  fontWeight: 800,
                  color: isTotalValid ? "#237449" : "var(--color-danger)",
                }}
              />
            }
          />
          <GradeInputs
            register={register}
            errors={errors}
            defaults={isEdit ? defaultValues : null}
            isEdit={isEdit}
          />
          {!isEdit && Number(values?.quizzes || 0) === 0 && (
            <Alert severity="info" sx={{ mt: 1.5 }}>
              درجة الاختبارات القصيرة صفر، لذلك لن يتمكن المعلمون من إنشاء
              «اختبار قصير» لهذه المواد.
            </Alert>
          )}
        </Paper>

        <Paper
          elevation={0}
          sx={{
            ...FORM_CARD_SX,
            display: "flex",
            justifyContent: "flex-end",
            gap: 1,
          }}
        >
          <Button
            type="submit"
            variant="contained"
            startIcon={
              loading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <SaveRounded />
              )
            }
            disabled={
              loading ||
              (isEdit ? !selectedOfferingId : !selectedIds.length) ||
              !isTotalValid
            }
          >
            {isEdit
              ? "حفظ التعديلات"
              : selectedIds.length > 1
                ? `حفظ التوزيع لـ ${selectedIds.length} مادة`
                : "حفظ التوزيع"}
          </Button>
          <Button
            type="button"
            variant="outlined"
            startIcon={<CloseRounded />}
            onClick={() =>
              navigate(
                isEdit
                  ? `/school/gradesCriteria/${id}`
                  : "/school/gradesCriteria"
              )
            }
            disabled={loading}
          >
            إلغاء
          </Button>
        </Paper>
      </Box>
    </Container>
  );
};

export default GradesCriteriaForm;
