import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import usePermissions from "@/utils/hooks/usePermissions";
import useGradingSystem from "@/utils/hooks/useGradingSystem";
import {
  getAcademicYearsRaw,
  getActiveAcademicYearRaw,
} from "@/APIs/school/academicYears";
import { getGradeLevelsRaw } from "@/APIs/school/gradeLevels";
import { getLecturesFeasibilityRaw } from "@/APIs/school/lectures";
import { getSubjectsListRaw, getSubjectsRaw } from "@/APIs/school/subjects";
import {
  copyTermsFromYearRaw,
  getTermsByYearRaw,
} from "@/APIs/school/terms";
import { normalizePreference } from "@/shared/timetable/slotPreference";
import {
  addSubjectOffering,
  copySubjectOfferingsFromYear,
  deleteSubjectOffering,
  fetchSubjectOfferings,
  saveTeachingPlan,
} from "@/APIs/school/subjectOfferings";
import { fetchStages } from "@/APIs/school/stages";
import { fetchSchoolSettings } from "@/APIs/school/schoolSettings";
import {
  buildDraftMapsFromOfferings,
  calculateWeeklyCapacityForStage,
  computeChangedPlanEntries,
  computeGradePlanTotals,
  computeOfferingStatistics,
  extractEntity,
  extractList,
  filterVisibleOfferings,
  findSourceAcademicYear,
  getMessage,
  hasInvalidPlanValues,
  idOf,
  isDuplicateOfferingMessage,
  labelOfGrade,
  labelOfSubject,
  labelOfTerm,
  normalizeCollection,
  normalizeOfferings,
  schoolSettingsOf,
  stageIdOfGrade,
  unwrap,
} from "./subjectOfferings.logic";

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

export const useSubjectOfferings = () => {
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
  const [importPlanOpen, setImportPlanOpen] = useState(false);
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

    const response = await getTermsByYearRaw(yearId);

    return normalizeCollection(
      extractList(response?.data),
      labelOfTerm
    ).sort((a, b) => Number(a?.order || 0) - Number(b?.order || 0));
  }, []);

  const loadTerms = useCallback(
    async (yearId) => {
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

        if (
          requestedTermId &&
          normalized.some((item) => item._id === requestedTermId)
        ) {
          return requestedTermId;
        }

        return activeTerm?._id || "";
      });

      return normalized;
    },
    [fetchTermsForYear, requestedTermId]
  );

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
    const nextDrafts = buildDraftMapsFromOfferings(loadedOfferings);

    setOfferings(loadedOfferings);
    setPlanDraft(nextDrafts.planDraft);
    setPreferenceDraft(nextDrafts.preferenceDraft);
    setAssessmentDraft(nextDrafts.assessmentDraft);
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
      normalizeOfferings(offerings, {
        subjectMap,
        gradeMap,
        termMap,
      }),
    [gradeMap, offerings, subjectMap, termMap]
  );

  const visibleOfferings = useMemo(
    () =>
      filterVisibleOfferings(normalizedOfferings, {
        selectedGradeId,
        search,
      }),
    [normalizedOfferings, search, selectedGradeId]
  );

  const updateAssessment = (offeringId, value) => {
    setAssessmentDraft((current) => ({ ...current, [offeringId]: value || "" }));
  };

  /*
   * الصفوف التي تغيّر فيها شيء — العدد أو التفضيل أو كلاهما.
   *
   * يُرسل الحقلان معًا في كل صف متغيّر: الخادم يكتب ما يصله فقط، غير أن
   * إرسال نصف الصف يعني أن تعديل التفضيل وحده يضيع عدد الحصص من الحساب
   * الذي يعتمد عليه فحص الجاهزية.
   */
  const changedPlanEntries = useMemo(
    () =>
      computeChangedPlanEntries(normalizedOfferings, {
        planDraft,
        preferenceDraft,
        assessmentDraft,
      }),
    [normalizedOfferings, planDraft, preferenceDraft, assessmentDraft]
  );

  const hasInvalidPlanValue = useMemo(
    () => hasInvalidPlanValues(normalizedOfferings, planDraft),
    [normalizedOfferings, planDraft]
  );

  const gradePlanTotals = useMemo(
    () => computeGradePlanTotals(normalizedOfferings, planDraft),
    [normalizedOfferings, planDraft]
  );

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
        changedPlanEntries.map((entry) => [entry.subjectOfferingId, entry])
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
    () => computeOfferingStatistics(normalizedOfferings),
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
        const message = result?.message || "تعذر إنشاء عرض المادة";

        if (isDuplicateOfferingMessage(message)) {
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
      const message = getMessage(requestError, "تعذر إنشاء عرض المادة");

      if (isDuplicateOfferingMessage(message)) {
        toast.info("عرض المادة موجود بالفعل؛ تم فتح الترم والصف الخاصين به");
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
    const source = findSourceAcademicYear(academicYears, selectedYearId);

    if (!source) {
      toast.info("لا توجد سنة سابقة متاحة للنسخ");
      return;
    }

    let sourceTerms = [];

    try {
      sourceTerms = await fetchTermsForYear(source._id);
    } catch (requestError) {
      toast.error(
        getMessage(requestError, "تعذر التحقق من ترمات السنة السابقة")
      );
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
          throw new Error(
            "تم طلب نسخ الترمات لكن لم يتم العثور على ترمات في السنة المستهدفة"
          );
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

  const handlePlanImported = async ({ gradeLevelId }) => {
    setSelectedGradeId(gradeLevelId);
    setSearch("");
    setPlanDraft({});
    setPreferenceDraft({});
    await loadOfferings();
  };

  const dialogDefaults = useMemo(
    () => ({
      subjectId: "",
      gradeLevelId: selectedGradeId || "",
      termId: selectedTermId || terms[0]?._id || "",
    }),
    [selectedGradeId, selectedTermId, terms]
  );

  return {
    permissions,
    isMinistryGrading,
    navigate,
    loadingInitial,
    loadingOfferings,
    saving,
    savingPlan,
    deletingId,
    dialogOpen,
    setDialogOpen,
    importPlanOpen,
    setImportPlanOpen,
    error,
    academicYears,
    activeYear,
    terms,
    subjects,
    gradeLevels,
    planDraft,
    preferenceDraft,
    assessmentDraft,
    slotsPerWeek,
    capacityByGrade,
    selectedYearId,
    selectedTermId,
    setSelectedTermId,
    selectedGradeId,
    setSelectedGradeId,
    search,
    setSearch,
    visibleOfferings,
    changedPlanEntries,
    hasInvalidPlanValue,
    gradePlanTotals,
    statistics,
    dialogDefaults,
    loadInitial,
    loadOfferings,
    updateAssessment,
    updatePlanValue,
    updatePreference,
    savePlan,
    changeYear,
    createOffering,
    removeOffering,
    copyFromPreviousYear,
    handlePlanImported,
  };
};
