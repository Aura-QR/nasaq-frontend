import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  fetchAcademicYears,
  getActiveAcademicYearRaw,
} from "@/APIs/school/academicYears";
import { fetchClassesList } from "@/APIs/school/classes";
import {
  copyLectureSchedule,
  deleteLecture,
  fetchLectures,
  fetchTermsByAcademicYear,
} from "@/APIs/school/lectures";
import { fetchSchoolSettings } from "@/APIs/school/schoolSettings";
import { fetchStages } from "@/APIs/school/stages";
import Days from "@/utils/constants/Days";
import Slots from "@/utils/constants/Slots";
import getArabicDays from "@/utils/helpers/getArabicDays";
import getLectureOrder from "@/utils/helpers/getLectureOrder";
import { useLectures } from "@/utils/hooks/apis/useLectures";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  buildLecturesCsvRows,
  buildScheduleMap,
  computeCopySummary,
  computeDayPeriodCounts,
  computeEffectivePeriodsPerDay,
  computeLectureStats,
  extractAcademicYears,
  extractList,
  getAcademicYear,
  getBucketCount,
  getClassLabel,
  getId,
  getSchoolSettingsData,
  getStageIdFromClass,
  mapLectures,
  mapTermOption,
  pickDefaultTerm,
  unwrapData,
} from "./lecturesList.logic";

const mapLectureItems = (data) =>
  mapLectures(data, { getArabicDays, getLectureOrder });

export const useLecturesList = () => {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [classFilter, setClassFilter] = useState(
    () => localStorage.getItem("nasaq:lectures:lastClassId") || ""
  );
  const [termId, setTermId] = useState("");
  const [defaultTermId, setDefaultTermId] = useState("");
  const [termOptions, setTermOptions] = useState([]);
  const [termsLoading, setTermsLoading] = useState(false);
  const [classRows, setClassRows] = useState([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [stageRows, setStageRows] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedLectureId, setSelectedLectureId] = useState(null);
  const [automationOpen, setAutomationOpen] = useState(false);
  const [automationScope, setAutomationScope] = useState("current");
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyLoading, setCopyLoading] = useState(false);
  const [copyYears, setCopyYears] = useState([]);
  const [copyYearsLoading, setCopyYearsLoading] = useState(false);
  const [copySourceYearId, setCopySourceYearId] = useState("");
  const [copySourceTermId, setCopySourceTermId] = useState("");
  const [copySourceTerms, setCopySourceTerms] = useState([]);
  const [copySourceTermsLoading, setCopySourceTermsLoading] = useState(false);
  const [copyTargetTermId, setCopyTargetTermId] = useState("");
  const [copyResult, setCopyResult] = useState(null);

  const savedTermId = useMemo(
    () => localStorage.getItem("nasaq:lectures:lastTermId") || "",
    []
  );

  const permissions = usePermissions("lectures");

  useEffect(() => {
    let mounted = true;

    const loadClasses = async () => {
      setClassesLoading(true);

      try {
        const [
          classesResponse,
          activeYearResponse,
          stagesResponse,
          settingsResponse,
        ] = await Promise.all([
          fetchClassesList(),
          getActiveAcademicYearRaw().catch(() => null),
          fetchStages(),
          fetchSchoolSettings().catch(() => null),
        ]);

        if (!mounted) {
          return;
        }

        if (classesResponse?.status === false) {
          setClassRows([]);
          setClassesLoading(false);
          return;
        }

        const allRows = extractList(classesResponse);

        setStageRows(
          stagesResponse?.status === false ? [] : extractList(stagesResponse)
        );
        setSchoolSettings(getSchoolSettingsData(settingsResponse));

        const activeYear = unwrapData(activeYearResponse);
        const activeYearId = getId(activeYear);

        const rows = activeYearId
          ? allRows.filter(
              (item) => getId(getAcademicYear(item)) === activeYearId
            )
          : allRows;

        setClassRows(rows);

        if (
          classFilter &&
          !rows.some((item) => getId(item) === classFilter)
        ) {
          setClassFilter("");
          setTermId("");
          setDefaultTermId("");
          localStorage.removeItem("nasaq:lectures:lastClassId");
          localStorage.removeItem("nasaq:lectures:lastTermId");
        }
      } catch (error) {
        if (!mounted) {
          return;
        }

        setClassRows([]);
        toast.error(
          error?.response?.data?.message ||
            "تعذر تحميل فصول السنة الدراسية الحالية"
        );
      } finally {
        if (mounted) {
          setClassesLoading(false);
        }
      }
    };

    loadClasses();

    return () => {
      mounted = false;
    };
  }, [classFilter]);

  const safeClassFilter = useMemo(
    () =>
      classRows.some((item) => getId(item) === classFilter) ? classFilter : "",
    [classRows, classFilter]
  );

  const selectedClass = useMemo(
    () => classRows.find((item) => getId(item) === safeClassFilter) || null,
    [classRows, safeClassFilter]
  );

  const selectedClassLabel = useMemo(
    () => getClassLabel(selectedClass),
    [selectedClass]
  );

  const selectedStage = useMemo(() => {
    const stageId = getStageIdFromClass(selectedClass);
    return stageRows.find((item) => getId(item) === stageId) || null;
  }, [selectedClass, stageRows]);

  const effectivePeriodsPerDay = useMemo(
    () => computeEffectivePeriodsPerDay(selectedStage, schoolSettings),
    [selectedStage, schoolSettings]
  );

  const visibleSlots = useMemo(
    () => Slots.slice(0, effectivePeriodsPerDay),
    [effectivePeriodsPerDay]
  );

  const dayPeriodCounts = useMemo(
    () => computeDayPeriodCounts(Days, selectedStage, schoolSettings),
    [selectedStage, schoolSettings]
  );

  const selectedClassAcademicYearId = useMemo(() => {
    if (!selectedClass) {
      return "";
    }

    return getId(getAcademicYear(selectedClass));
  }, [selectedClass]);

  const openCopySchedule = () => {
    if (!permissions.add) {
      return;
    }

    if (!selectedClassAcademicYearId || !termOptions.length) {
      toast.info("اختر فصلًا يحتوي على سنة دراسية وترمات أولًا");
      return;
    }

    setCopyTargetTermId(
      termId || defaultTermId || termOptions[0]?.value || ""
    );
    setCopySourceYearId("");
    setCopySourceTermId("");
    setCopySourceTerms([]);
    setCopyResult(null);
    setCopyOpen(true);
  };

  useEffect(() => {
    let mounted = true;

    const loadCopyYears = async () => {
      if (!copyOpen) {
        return;
      }

      setCopyYearsLoading(true);

      try {
        const response = await fetchAcademicYears();

        if (!mounted) {
          return;
        }

        if (response?.status === false) {
          setCopyYears([]);
          toast.error(response?.message || "تعذر تحميل السنوات الدراسية");
          return;
        }

        const years = extractAcademicYears(response);
        setCopyYears(years);

        const targetYearId = selectedClassAcademicYearId;
        const sameYearHasOtherTerm = termOptions.some(
          (item) => item.value !== (copyTargetTermId || termId)
        );

        const defaultSourceYear = sameYearHasOtherTerm
          ? targetYearId
          : getId(years.find((item) => getId(item) !== targetYearId));

        setCopySourceYearId(
          (current) => current || defaultSourceYear || targetYearId || ""
        );
      } catch (error) {
        if (mounted) {
          setCopyYears([]);
          toast.error(
            error?.response?.data?.message || "تعذر تحميل السنوات الدراسية"
          );
        }
      } finally {
        if (mounted) {
          setCopyYearsLoading(false);
        }
      }
    };

    loadCopyYears();

    return () => {
      mounted = false;
    };
  }, [
    copyOpen,
    selectedClassAcademicYearId,
    termOptions,
    copyTargetTermId,
    termId,
  ]);

  useEffect(() => {
    let mounted = true;

    const loadSourceTerms = async () => {
      if (!copyOpen || !copySourceYearId) {
        setCopySourceTerms([]);
        setCopySourceTermId("");
        setCopySourceTermsLoading(false);
        return;
      }

      setCopySourceTermsLoading(true);

      try {
        const response = await fetchTermsByAcademicYear(copySourceYearId, {
          force: true,
        });

        if (!mounted) {
          return;
        }

        if (response?.status === false) {
          setCopySourceTerms([]);
          setCopySourceTermId("");
          toast.error(response?.message || "تعذر تحميل ترمات السنة المصدر");
          return;
        }

        const options = extractList(response)
          .map(mapTermOption)
          .filter((item) => item.value)
          .sort((a, b) => a.order - b.order);

        setCopySourceTerms(options);

        setCopySourceTermId((current) => {
          const currentIsValid = options.some(
            (item) =>
              item.value === current &&
              !(
                copySourceYearId === selectedClassAcademicYearId &&
                current === copyTargetTermId
              )
          );

          if (currentIsValid) {
            return current;
          }

          return (
            options.find(
              (item) =>
                !(
                  copySourceYearId === selectedClassAcademicYearId &&
                  item.value === copyTargetTermId
                )
            )?.value || ""
          );
        });
      } catch (error) {
        if (mounted) {
          setCopySourceTerms([]);
          setCopySourceTermId("");
          toast.error(
            error?.response?.data?.message || "تعذر تحميل ترمات السنة المصدر"
          );
        }
      } finally {
        if (mounted) {
          setCopySourceTermsLoading(false);
        }
      }
    };

    loadSourceTerms();

    return () => {
      mounted = false;
    };
  }, [
    copyOpen,
    copySourceYearId,
    copyTargetTermId,
    selectedClassAcademicYearId,
  ]);

  const copySummary = useMemo(
    () => computeCopySummary(copyResult),
    [copyResult]
  );

  const handleCopySchedule = async () => {
    if (copyLoading) {
      return;
    }

    if (
      !selectedClassAcademicYearId ||
      !copyTargetTermId ||
      !copySourceTermId
    ) {
      toast.info("اختر الترم المصدر والترم الهدف أولًا");
      return;
    }

    if (copyTargetTermId === copySourceTermId) {
      toast.error("الترم المصدر والترم الهدف يجب أن يكونا مختلفين");
      return;
    }

    setCopyLoading(true);
    setCopyResult(null);

    try {
      const response = await copyLectureSchedule(
        selectedClassAcademicYearId,
        copyTargetTermId,
        copySourceTermId
      );

      if (!response?.status) {
        toast.error(response?.message || "تعذر نسخ الجدول الدراسي");
        return;
      }

      const result = unwrapData(response) || {};
      setCopyResult(result);

      const refreshed = await fetchLectures(
        {
          page: 1,
          limit: 1000,
          classId: classFilter || undefined,
          termId: copyTargetTermId,
        },
        { force: true }
      );

      if (refreshed?.status) {
        setItems(mapLectureItems(refreshed?.data));
      }

      setTermId(copyTargetTermId);
      localStorage.setItem("nasaq:lectures:lastTermId", copyTargetTermId);

      toast.success(
        `تم نسخ الجدول: ${getBucketCount(result?.created)} حصة تم إنشاؤها`
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "حدث خطأ أثناء نسخ الجدول الدراسي"
      );
    } finally {
      setCopyLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const loadTerms = async () => {
      if (!classFilter) {
        setTermOptions([]);
        setDefaultTermId("");
        setTermId("");
        setTermsLoading(false);
        return;
      }

      if (classesLoading || !selectedClassAcademicYearId) {
        setTermOptions([]);
        setDefaultTermId("");
        setTermId("");
        setTermsLoading(classesLoading);
        return;
      }

      setTermsLoading(true);

      const termsResponse = await fetchTermsByAcademicYear(
        selectedClassAcademicYearId
      );

      if (!mounted) {
        return;
      }

      if (termsResponse?.status === false) {
        setTermOptions([]);
        setDefaultTermId("");
        setTermId("");
        setTermsLoading(false);
        return;
      }

      const options = extractList(termsResponse)
        .map(mapTermOption)
        .filter((item) => item.value)
        .sort((a, b) => a.order - b.order);

      setTermOptions(options);

      const defaultTerm = pickDefaultTerm(options, savedTermId);
      const nextDefaultTermId = defaultTerm?.value || "";

      setDefaultTermId(nextDefaultTermId);
      setTermId(nextDefaultTermId);
      setTermsLoading(false);
    };

    loadTerms();

    return () => {
      mounted = false;
    };
  }, [
    classFilter,
    classesLoading,
    selectedClassAcademicYearId,
    savedTermId,
  ]);

  useEffect(() => {
    if (classFilter) {
      localStorage.setItem("nasaq:lectures:lastClassId", classFilter);
    } else {
      localStorage.removeItem("nasaq:lectures:lastClassId");
    }
  }, [classFilter]);

  useEffect(() => {
    if (termId) {
      localStorage.setItem("nasaq:lectures:lastTermId", termId);
    } else if (!classFilter) {
      localStorage.removeItem("nasaq:lectures:lastTermId");
    }
  }, [termId, classFilter]);

  const filters = useMemo(
    () => ({
      page: 1,
      limit: 1000,
      classId: classFilter || undefined,
      termId: termId || undefined,
    }),
    [classFilter, termId]
  );

  const { lectures, loading } = useLectures(filters, {
    enabled: !classesLoading && !termsLoading,
  });

  useEffect(() => {
    setItems(mapLectureItems(lectures));
  }, [lectures]);

  const selectedTermLabel =
    termOptions.find((item) => item.value === termId)?.label || "";

  const visibleItems = items;
  const stats = useMemo(() => computeLectureStats(items), [items]);
  const csvData = useMemo(
    () => buildLecturesCsvRows(visibleItems),
    [visibleItems]
  );
  const scheduleMap = useMemo(() => buildScheduleMap(items), [items]);

  const handleClassChange = (nextValue) => {
    setClassFilter(nextValue);
    setTermId("");
    setDefaultTermId("");
    localStorage.removeItem("nasaq:lectures:lastTermId");
  };

  const openAutomation = (scope) => {
    setAutomationScope(scope);
    setAutomationOpen(true);
  };

  const openAddFromCell = (dayId, slotId) => {
    if (!permissions.add || !classFilter || !termId) {
      return;
    }

    const params = new URLSearchParams({
      classId: classFilter,
      termId,
      day: String(dayId),
      slot: String(slotId),
    });

    navigate(`/school/lectures/add?${params.toString()}`);
  };

  const openEditLecture = (lectureId) => {
    if (!permissions.edit || !lectureId) {
      return;
    }

    navigate(`/school/lectures/edit/${lectureId}?isComingFromClass=true`);
  };

  const openDeleteLecture = (lectureId) => {
    setSelectedLectureId(lectureId);
    setDeleteOpen(true);
  };

  const handleDeleteLecture = async () => {
    if (!selectedLectureId) {
      return;
    }

    try {
      const response = await deleteLecture(selectedLectureId);

      if (!response?.status) {
        toast.error(response?.message || response || "تعذر حذف الحصة");
        return;
      }

      setItems((previousItems) =>
        previousItems.filter((item) => item.id !== selectedLectureId)
      );

      setDeleteOpen(false);
      setSelectedLectureId(null);
      toast.success("تم حذف الحصة بنجاح");
    } catch (error) {
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء حذف الحصة");
    }
  };

  const handleAutomationCommitted = async () => {
    const refreshed = await fetchLectures(
      {
        page: 1,
        limit: 1000,
        classId: classFilter || undefined,
        termId: termId || undefined,
      },
      { force: true }
    );

    if (refreshed?.status) {
      setItems(mapLectureItems(refreshed?.data));
    }
  };

  const handleNavigateToCurriculum = (gradeLevelId) => {
    const params = new URLSearchParams();
    if (termId) params.set("termId", termId);
    if (gradeLevelId) params.set("gradeLevelId", gradeLevelId);
    navigate(`/subject-offerings?${params.toString()}`);
  };

  const handleCopySourceYearChange = (value) => {
    setCopySourceYearId(value);
    setCopySourceTermId("");
    setCopyResult(null);
  };

  const handleCopySourceTermChange = (value) => {
    setCopySourceTermId(value);
    setCopyResult(null);
  };

  const handleCopyTargetTermChange = (nextValue) => {
    setCopyTargetTermId(nextValue);

    if (
      copySourceYearId === selectedClassAcademicYearId &&
      copySourceTermId === nextValue
    ) {
      setCopySourceTermId("");
    }

    setCopyResult(null);
  };

  const readyForSchedule =
    Boolean(classFilter) &&
    Boolean(termId) &&
    !classesLoading &&
    !termsLoading;

  return {
    permissions,
    classFilter,
    safeClassFilter,
    termId,
    termOptions,
    termsLoading,
    classRows,
    classesLoading,
    selectedClass,
    selectedClassLabel,
    selectedClassAcademicYearId,
    selectedTermLabel,
    effectivePeriodsPerDay,
    visibleSlots,
    dayPeriodCounts,
    visibleItems,
    stats,
    csvData,
    scheduleMap,
    loading,
    readyForSchedule,
    deleteOpen,
    setDeleteOpen,
    automationOpen,
    setAutomationOpen,
    automationScope,
    openAutomation,
    copyOpen,
    setCopyOpen,
    copyLoading,
    copyYears,
    copyYearsLoading,
    copySourceYearId,
    copySourceTermId,
    copySourceTerms,
    copySourceTermsLoading,
    copyTargetTermId,
    copyResult,
    copySummary,
    openCopySchedule,
    handleCopySchedule,
    handleCopySourceYearChange,
    handleCopySourceTermChange,
    handleCopyTargetTermChange,
    handleClassChange,
    openAddFromCell,
    openEditLecture,
    openDeleteLecture,
    handleDeleteLecture,
    handleAutomationCommitted,
    handleNavigateToCurriculum,
  };
};
