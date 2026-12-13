import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Checkbox,
  Grid,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";

import Select from "@/components/Select/Select";
import Input from "@/components/Input/Input";
import MCQExams from "@/utils/constants/MCQExams";
import { fetchAcademicYears } from "@/APIs/school/academicYears";
import { fetchTermsByAcademicYear } from "@/APIs/school/lectures";
import { fetchSubjectOfferings } from "@/APIs/school/subjectOfferings";
import { fetchSubjects } from "@/APIs/school/subjects";
import { fetchGradeLevels } from "@/APIs/school/gradeLevels";
import { getSchoolClasses } from "@/APIs/school/classes";
import {
  buildSubjectOptionsFromOfferings,
  extractList,
  filterClassOptionsForGrade,
  findMatchingOffering,
  getArray,
  localizeFieldError,
  mapAcademicYear,
  mapGradeLevel,
  mapSubjectFromOffering,
  mapTerm,
  normalizeId,
} from "../examEdit.logic";

const ExamDataInputs = ({ register, errors, setValue, watch }) => {
  const [academicYears, setAcademicYears] = useState([]);
  const [terms, setTerms] = useState([]);
  const [gradeLevels, setGradeLevels] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [schoolClasses, setSchoolClasses] = useState([]);

  const [loadingYears, setLoadingYears] = useState(true);
  const [loadingTerms, setLoadingTerms] = useState(false);
  const [loadingGradeLevels, setLoadingGradeLevels] = useState(false);
  const [loadingOfferings, setLoadingOfferings] = useState(false);
  const [loadingCatalogSubjects, setLoadingCatalogSubjects] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const [setupError, setSetupError] = useState("");

  const academicYearId = normalizeId(watch("academicYearId"));
  const termId = normalizeId(watch("termId"));
  const gradeLevelId = normalizeId(watch("gradeLevelId"));
  const subjectId = normalizeId(watch("subjectId"));
  const subjectOfferingId = normalizeId(watch("subjectOfferingId"));

  const selectedClassIds = getArray(watch("classIds"))
    .map(normalizeId)
    .filter(Boolean);

  useEffect(() => {
    let active = true;

    const loadYears = async () => {
      setLoadingYears(true);
      setSetupError("");

      try {
        const response = await fetchAcademicYears();

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setAcademicYears([]);
          setSetupError(response?.message || "تعذر تحميل السنوات الدراسية");
          return;
        }

        setAcademicYears(
          extractList(response)
            .map(mapAcademicYear)
            .filter((item) => item.id && item.name)
        );
      } catch (error) {
        if (active) {
          setAcademicYears([]);
          setSetupError(
            error?.response?.data?.message || "تعذر تحميل السنوات الدراسية"
          );
        }
      } finally {
        if (active) {
          setLoadingYears(false);
        }
      }
    };

    loadYears();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadGradeLevels = async () => {
      setLoadingGradeLevels(true);

      try {
        const response = await fetchGradeLevels();

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setGradeLevels([]);
          setSetupError(response?.message || "تعذر تحميل الصفوف الدراسية");
          return;
        }

        setGradeLevels(
          extractList(response)
            .map(mapGradeLevel)
            .filter((item) => item.id && item.name)
            .sort((a, b) => a.order - b.order)
        );
      } catch (error) {
        if (active) {
          setGradeLevels([]);
          setSetupError(
            error?.response?.data?.message || "تعذر تحميل الصفوف الدراسية"
          );
        }
      } finally {
        if (active) {
          setLoadingGradeLevels(false);
        }
      }
    };

    loadGradeLevels();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadCatalogSubjects = async () => {
      setLoadingCatalogSubjects(true);

      try {
        await fetchSubjects({
          page: 1,
          limit: 1000,
        });
      } catch {
        // preserved no-op on error
      } finally {
        if (active) {
          setLoadingCatalogSubjects(false);
        }
      }
    };

    loadCatalogSubjects();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadTerms = async () => {
      setTerms([]);
      setOfferings([]);
      setValue("subjectOfferingId", "");

      if (!academicYearId) {
        return;
      }

      setLoadingTerms(true);
      setSetupError("");

      try {
        const response = await fetchTermsByAcademicYear(academicYearId);

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setTerms([]);
          setSetupError(response?.message || "تعذر تحميل الترمات");
          return;
        }

        setTerms(
          extractList(response)
            .map(mapTerm)
            .filter((item) => item.id)
            .sort((a, b) => a.order - b.order)
        );
      } catch (error) {
        if (active) {
          setTerms([]);
          setSetupError(
            error?.response?.data?.message || "تعذر تحميل الترمات"
          );
        }
      } finally {
        if (active) {
          setLoadingTerms(false);
        }
      }
    };

    loadTerms();

    return () => {
      active = false;
    };
  }, [academicYearId, setValue]);

  useEffect(() => {
    let active = true;

    const loadOfferings = async () => {
      setOfferings([]);
      setValue("subjectOfferingId", "");

      if (!termId || !gradeLevelId) {
        return;
      }

      setLoadingOfferings(true);
      setSetupError("");

      try {
        let response = await fetchSubjectOfferings({
          termId,
          gradeLevelId,
        });

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setOfferings([]);
          setSetupError(response?.message || "تعذر تحميل المواد المفعلة");
          return;
        }

        let list = extractList(response);

        /*
         * بعض نسخ الباك القديمة ترجع قائمة فارغة من
         * /subject-offerings/by-term/:termId
         * رغم وجود البيانات في list endpoint.
         * نجرب المسار الاحتياطي قبل اعتبار الترم بلا مواد.
         */
        if (list.length === 0) {
          const fallbackResponse = await fetchSubjectOfferings(
            {
              termId,
              gradeLevelId,
            },
            {
              forceListEndpoint: true,
            }
          );

          if (!active) {
            return;
          }

          if (fallbackResponse?.status !== false) {
            const fallbackList = extractList(fallbackResponse);

            if (fallbackList.length > 0) {
              list = fallbackList;
            }
          }
        }

        setOfferings(list);
      } catch (error) {
        if (active) {
          setOfferings([]);
          setSetupError(
            error?.response?.data?.message || "تعذر تحميل المواد المفعلة"
          );
        }
      } finally {
        if (active) {
          setLoadingOfferings(false);
        }
      }
    };

    loadOfferings();

    return () => {
      active = false;
    };
  }, [termId, gradeLevelId, setValue]);

  useEffect(() => {
    let active = true;

    const loadClasses = async () => {
      setSchoolClasses([]);

      if (!academicYearId || !gradeLevelId) {
        return;
      }

      setLoadingClasses(true);

      try {
        const response = await getSchoolClasses({
          page: 1,
          limit: 1000,
          academicYearId,
          gradeLevelId,
        });

        if (!active) {
          return;
        }

        if (response?.status === false) {
          setSchoolClasses([]);
          return;
        }

        setSchoolClasses(extractList(response));
      } catch {
        if (active) {
          setSchoolClasses([]);
        }
      } finally {
        if (active) {
          setLoadingClasses(false);
        }
      }
    };

    loadClasses();

    return () => {
      active = false;
    };
  }, [academicYearId, gradeLevelId]);

  const subjectOptions = useMemo(
    () => buildSubjectOptionsFromOfferings(offerings),
    [offerings]
  );

  const usingCatalogFallback = false;

  /*
   * الـSelect ما زال يعرض subjectId للمستخدم، لكن CreateExamDto الحالي
   * يحتاج subjectOfferingId. لذلك نربط الاختيار بالعرض المطابق
   * لنفس المادة + الصف + الترم ونخزنه في hidden field.
   */
  useEffect(() => {
    if (!subjectId || !termId || !gradeLevelId) {
      if (subjectOfferingId) {
        setValue("subjectOfferingId", "", {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      return;
    }

    const matchingOffering = findMatchingOffering(offerings, {
      subjectId,
      gradeLevelId,
      termId,
    });

    const nextOfferingId = normalizeId(matchingOffering);

    if (nextOfferingId !== subjectOfferingId) {
      setValue("subjectOfferingId", nextOfferingId, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [
    offerings,
    subjectId,
    termId,
    gradeLevelId,
    subjectOfferingId,
    setValue,
  ]);

  const classOptions = useMemo(
    () => filterClassOptionsForGrade(schoolClasses, gradeLevelId),
    [schoolClasses, gradeLevelId]
  );

  useEffect(() => {
    if (selectedClassIds.length === 0 || classOptions.length === 0) {
      return;
    }

    const allowedIds = new Set(classOptions.map((item) => item.id));
    const validIds = selectedClassIds.filter((id) => allowedIds.has(id));

    if (validIds.length !== selectedClassIds.length) {
      setValue("classIds", validIds, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [classOptions, selectedClassIds, setValue]);

  const updateValue = (field, value) => {
    setValue(field, value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  return (
    <>
      <input type="hidden" {...register("subjectOfferingId")} />

      {setupError && (
        <Alert
          severity="warning"
          sx={{
            mb: 1.4,
            borderRadius: "12px",
            fontSize: "10px",
          }}
        >
          {setupError}
        </Alert>
      )}

      <Grid
        container
        spacing={{
          xs: 1.5,
          md: 2,
        }}
        alignItems="flex-start"
      >
        <Grid item xs={12} sm={6} lg={3}>
          <Select
            key={`year-${academicYearId}-${academicYears.length}`}
            register={register}
            registerName="academicYearId"
            data={academicYears}
            name="name"
            error={localizeFieldError(errors.academicYearId?.message)}
            label="السنة الدراسية"
            required
            disabled={loadingYears}
            defaultValue={academicYearId}
            onChange={(value) => {
              const nextValue = normalizeId(value);

              updateValue("academicYearId", nextValue);
              updateValue("termId", "");
              updateValue("gradeLevelId", "");
              updateValue("subjectId", "");
              updateValue("subjectOfferingId", "");
              updateValue("classIds", []);
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Select
            key={`term-${academicYearId}-${termId}-${terms.length}`}
            register={register}
            registerName="termId"
            data={terms}
            name="name"
            error={localizeFieldError(errors.termId?.message)}
            label="الترم"
            required
            disabled={loadingTerms || !academicYearId || terms.length === 0}
            defaultValue={termId}
            onChange={(value) => {
              const nextValue = normalizeId(value);

              updateValue("termId", nextValue);
              updateValue("subjectId", "");
              updateValue("subjectOfferingId", "");
              updateValue("classIds", []);
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Select
            key={`grade-${academicYearId}-${gradeLevelId}-${gradeLevels.length}`}
            register={register}
            registerName="gradeLevelId"
            data={gradeLevels}
            name="name"
            error={localizeFieldError(errors.gradeLevelId?.message)}
            label="الصف الدراسي"
            required
            disabled={
              loadingGradeLevels || !academicYearId || gradeLevels.length === 0
            }
            defaultValue={gradeLevelId}
            onChange={(value) => {
              const nextValue = normalizeId(value);

              updateValue("gradeLevelId", nextValue);
              updateValue("subjectId", "");
              updateValue("subjectOfferingId", "");
              updateValue("classIds", []);
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Select
            key={`subject-${termId}-${gradeLevelId}-${subjectId}-${subjectOptions.length}`}
            register={register}
            registerName="subjectId"
            data={subjectOptions}
            name="name"
            error={localizeFieldError(errors.subjectId?.message)}
            label="المادة"
            required
            disabled={
              loadingOfferings ||
              !termId ||
              !gradeLevelId ||
              subjectOptions.length === 0
            }
            defaultValue={subjectId}
            onChange={(value) => {
              const nextValue = normalizeId(value);

              const matchingOffering = offerings.find(
                (offering) => mapSubjectFromOffering(offering).id === nextValue
              );

              updateValue("subjectId", nextValue);
              updateValue("subjectOfferingId", normalizeId(matchingOffering));
              updateValue("classIds", []);
            }}
          />

          <Typography
            sx={{
              mt: 0.55,
              px: 0.35,
              minHeight: 16,
              color:
                subjectOptions.length === 0 &&
                termId &&
                gradeLevelId &&
                !loadingOfferings
                  ? "#a06a13"
                  : "var(--color-muted)",
              fontSize: "9.5px",
              fontWeight: usingCatalogFallback ? 700 : 500,
            }}
          >
            {loadingOfferings || loadingCatalogSubjects
              ? "جاري تحميل المواد..."
              : !termId
                ? "اختر الترم أولًا"
                : !gradeLevelId
                  ? "اختر الصف الدراسي أولًا"
                  : subjectOptions.length === 0
                    ? "لا توجد مواد متاحة حاليًا"
                    : usingCatalogFallback
                      ? "لا توجد عروض مواد لهذا الصف والترم؛ تم عرض مواد المدرسة المتاحة."
                      : `${subjectOptions.length} مادة مفعّلة لهذا الصف والترم`}
          </Typography>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Select
            register={register}
            registerName="examType"
            data={MCQExams}
            name="value"
            error={localizeFieldError(errors.examType?.message)}
            label="نوع الاختبار"
            required
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Input
            register={register}
            registerName="startDate"
            error={localizeFieldError(errors.startDate?.message)}
            label="تاريخ البدء"
            required
            type="date"
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Input
            register={register}
            registerName="endDate"
            error={localizeFieldError(errors.endDate?.message)}
            label="تاريخ الانتهاء"
            required
            type="date"
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Input
            register={register}
            registerName="duration"
            error={localizeFieldError(errors.duration?.message)}
            label="المدة بالدقائق"
            required
            valueAsNumber
            type="number"
            inputProps={{
              min: 1,
              step: 1,
            }}
          />
        </Grid>

        <Grid
          item
          xs={12}
          sm={12}
          lg={12}
          sx={{
            "& .MuiFormHelperText-root": {
              mx: 0.35,
              mt: 0.55,
              fontSize: "9.5px",
            },
          }}
        >
          <TextField
            select
            fullWidth
            label="الفصول"
            value={selectedClassIds}
            onChange={(event) => {
              const value = event.target.value;

              updateValue(
                "classIds",
                typeof value === "string" ? value.split(",") : value
              );
            }}
            disabled={
              loadingClasses ||
              !academicYearId ||
              !gradeLevelId ||
              !subjectId ||
              classOptions.length === 0
            }
            error={Boolean(errors.classIds)}
            helperText={
              errors.classIds?.message ||
              (!academicYearId
                ? "اختر السنة الدراسية أولًا"
                : !gradeLevelId
                  ? "اختر الصف الدراسي أولًا"
                  : !subjectId
                    ? "اختر المادة أولًا"
                    : classOptions.length === 0
                      ? "لا توجد فصول متاحة لهذا الصف في السنة المختارة"
                      : `${classOptions.length} فصل متاح`)
            }
            SelectProps={{
              multiple: true,
              renderValue: (selected) =>
                classOptions
                  .filter((item) => selected.includes(item.id))
                  .map((item) => item.name)
                  .join("، "),
              MenuProps: {
                PaperProps: {
                  sx: {
                    maxHeight: 320,
                    borderRadius: "12px",
                    direction: "rtl",
                    mt: 0.5,
                  },
                },
              },
            }}
          >
            {classOptions.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                <Checkbox
                  size="small"
                  checked={selectedClassIds.includes(item.id)}
                />
                <ListItemText primary={item.name} />
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>
    </>
  );
};

export default ExamDataInputs;
