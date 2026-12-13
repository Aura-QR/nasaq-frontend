import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

import { getDutySupervisorsRaw } from "@/APIs/school/duty";
import { fetchLectures } from "@/APIs/school/lectures";
import { fetchActiveAcademicYear } from "@/APIs/school/academicYears";
import { isActiveYearRecord } from "@/utils/academicRecordYear";
import { fetchMyDay } from "@/APIs/school/notifications";
import { addPreparation, fetchPreparations } from "@/APIs/school/preparation";

import {
  DAYS,
  buildPreparationTargetPath,
  computePreparationCounts,
  extractCollection,
  extractDutySupervisorAssignment,
  formatLocalDate,
  getClassId,
  getClassLabel,
  getDateForDay,
  getDutySupervisorEntries,
  getErrorMessage,
  getLectureDayKey,
  getLectureId,
  getLecturePreparationState,
  getPreparationLectureId,
  getSlotLabel,
  getSlotNumber,
  getStartOfWeek,
  getSubjectData,
  isFailedResponse,
  normalizeId,
  normalizeText,
  resolveTeacherId,
} from "./teacherSchedule.logic";

const loadPreparationsForTeacher = async (teacherId, weekOf) => {
  const response = await fetchPreparations({
    teacherId,
    weekOf,
    limit: 500,
  });

  return isFailedResponse(response)
    ? []
    : extractCollection(response, ["preparations"]);
};

export default function useTeacherScheduleData({
  authRoot,
  currentUser,
  searchParams,
  navigate,
}) {
  const isPreparationMode = searchParams.get("mode") === "prepare";
  const requestedPreparationLectureId = String(
    searchParams.get("lectureId") || ""
  ).trim();

  const teacherId = resolveTeacherId(authRoot, currentUser);

  const today = useMemo(() => new Date(), []);
  const currentWeekStart = useMemo(() => getStartOfWeek(today), [today]);

  const [weekStart, setWeekStart] = useState(() => {
    const queryWeek = String(searchParams.get("weekOf") || "").trim();
    if (queryWeek) {
      const parsed = new Date(`${queryWeek}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return getStartOfWeek(parsed);
      }
    }
    return getStartOfWeek(today);
  });

  const todayKey = DAYS.find((day) => day.jsDay === today.getDay())?.key;
  const isCurrentWeek =
    formatLocalDate(weekStart) === formatLocalDate(currentWeekStart);

  const changeWeek = useCallback((offset) => {
    setWeekStart((current) => {
      const next = new Date(current);
      next.setDate(current.getDate() + offset * 7);
      return getStartOfWeek(next);
    });
  }, []);

  const goToCurrentWeek = useCallback(() => {
    setWeekStart(getStartOfWeek(today));
  }, [today]);

  const [lectures, setLectures] = useState([]);
  const [preparations, setPreparations] = useState([]);
  const [dutyDays, setDutyDays] = useState({});
  const [todaySupervisorAssignment, setTodaySupervisorAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [preparationFilter, setPreparationFilter] = useState("all");

  const [selectedLecture, setSelectedLecture] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [submittingPreparation, setSubmittingPreparation] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    /*
     * في وضع إضافة التحضير نعرض كل حصص المعلم.
     * الحصة المحضّرة تظهر كـ "فتح التحضير"،
     * وغير المحضّرة يظهر لها "إضافة تحضير".
     */
    if (isPreparationMode) {
      setPreparationFilter("all");
    }
  }, [isPreparationMode]);

  const loadSchedule = useCallback(
    async ({ silent = false } = {}) => {
      if (!teacherId) {
        setLectures([]);
        setPreparations([]);
        setDutyDays({});
        setTodaySupervisorAssignment(null);
        setError("تعذر تحديد حساب المعلم الحالي. سجّل الدخول مرة أخرى.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const todayDate = formatLocalDate(today);

        const [lectureResponse, supervisorResponse, yearResponse] = await Promise.all([
          fetchLectures({ teacherId, page: 1, limit: 500 }, { force: true }),
          getDutySupervisorsRaw({ date: todayDate }).catch(() => null),
          fetchActiveAcademicYear({ force: true }),
        ]);

        if (isFailedResponse(lectureResponse)) {
          throw new Error(getErrorMessage(lectureResponse, "تعذر تحميل جدول المعلم"));
        }

        const activeYear =
          yearResponse?.data?.academicYear ||
          yearResponse?.data?.year ||
          yearResponse?.data;
        const activeYearId = normalizeId(activeYear);
        if (yearResponse?.status === false || !activeYearId) {
          throw new Error("تعذر تحديد السنة الدراسية النشطة");
        }

        const lectureList = extractCollection(lectureResponse, ["lectures"]).filter(
          (lecture) => isActiveYearRecord(lecture, activeYearId)
        );

        const preparationList = await loadPreparationsForTeacher(
          teacherId,
          formatLocalDate(weekStart)
        );

        // `my-day` هو المصدر الحقيقي للاستئذان والاحتياطي في يوم محدد.
        // نحمله لكل أيام الأسبوع بالتوازي حتى يظهر الاحتياطي داخل نفس الجدول،
        // والحصة المعفاة بالاستئذان تفضل ظاهرة ومعلّمة بدل ما تختفي.
        const dutyEntries = await Promise.all(
          DAYS.map(async (day) => {
            const date = formatLocalDate(getDateForDay(weekStart, day.jsDay));
            const response = await fetchMyDay(date);
            return [day.key, response.status ? response.data : null];
          })
        );

        setLectures(lectureList);
        setPreparations(preparationList);
        setDutyDays(Object.fromEntries(dutyEntries));
        setTodaySupervisorAssignment(
          supervisorResponse
            ? extractDutySupervisorAssignment(supervisorResponse, todayDate)
            : null
        );
      } catch (requestError) {
        setLectures([]);
        setPreparations([]);
        setDutyDays({});
        setTodaySupervisorAssignment(null);
        setError(
          requestError?.message ||
            requestError?.response?.data?.message ||
            "حدث خطأ أثناء تحميل الجدول"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [teacherId, weekStart, today]
  );

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const preparationByLecture = useMemo(() => {
    const map = new Map();
    preparations.forEach((preparation) => {
      const lectureId = getPreparationLectureId(preparation);
      if (lectureId && !map.has(lectureId)) {
        map.set(lectureId, preparation);
      }
    });
    return map;
  }, [preparations]);

  const enrichedLectures = useMemo(
    () =>
      lectures
        .map((lecture) => {
          const scheduleDayKey = getLectureDayKey(lecture);
          const scheduleSlot = getSlotNumber(lecture);
          const lectureId = getLectureId(lecture);
          const dutySlots = dutyDays?.[scheduleDayKey]?.slots ?? [];

          const ownDutySlot = dutySlots.find((slot) => {
            if (slot?.kind !== "own") return false;
            const dutyLectureId = normalizeId(slot?.lectureId);
            if (dutyLectureId && lectureId) return dutyLectureId === lectureId;
            return Number(slot?.slot) === scheduleSlot;
          });

          return {
            ...lecture,
            scheduleDayKey,
            scheduleSubject: getSubjectData(lecture),
            scheduleClassId: getClassId(lecture),
            scheduleClassLabel: getClassLabel(lecture),
            scheduleSlot,
            schedulePreparation: preparationByLecture.get(lectureId) || null,
            scheduleExcusedByLeave: Boolean(ownDutySlot?.excusedByLeave),
          };
        })
        .filter((lecture) => lecture.scheduleDayKey),
    [lectures, preparationByLecture, dutyDays]
  );

  /*
   * لو جايين من "تحضيراتي" ومعانا lectureId،
   * افتح نموذج التحضير الحديث تلقائيًا.
   */
  useEffect(() => {
    if (!isPreparationMode || !requestedPreparationLectureId || selectedLecture) {
      return;
    }

    const requestedLecture = enrichedLectures.find(
      (lecture) => getLectureId(lecture) === requestedPreparationLectureId
    );
    if (!requestedLecture) return;

    const targetPath = buildPreparationTargetPath(requestedLecture, {
      isPreparationMode: true,
      weekStart,
    });
    if (targetPath) {
      navigate(targetPath, { replace: true });
    }
  }, [
    isPreparationMode,
    requestedPreparationLectureId,
    enrichedLectures,
    selectedLecture,
    weekStart,
    navigate,
  ]);

  const subjectOptions = useMemo(() => {
    const map = new Map();
    enrichedLectures.forEach((lecture) => {
      const subject = lecture.scheduleSubject;
      const key = subject.id || subject.label;
      if (key && !map.has(key)) map.set(key, subject);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "ar")
    );
  }, [enrichedLectures]);

  const classOptions = useMemo(() => {
    const map = new Map();
    enrichedLectures.forEach((lecture) => {
      const id = lecture.scheduleClassId;
      if (id && !map.has(id)) {
        map.set(id, { id, label: lecture.scheduleClassLabel });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "ar")
    );
  }, [enrichedLectures]);

  const filteredLectures = useMemo(() => {
    const query = normalizeText(search);
    return enrichedLectures.filter((lecture) => {
      const subject = lecture.scheduleSubject;
      const prepState = getLecturePreparationState(lecture);

      if (
        subjectFilter &&
        subject.id !== subjectFilter &&
        subject.label !== subjectFilter
      ) {
        return false;
      }

      if (classFilter && lecture.scheduleClassId !== classFilter) {
        return false;
      }

      // «تم التحضير» تعني أن خطوات النموذج المطلوبة مكتملة.
      if (preparationFilter === "prepared" && prepState.key !== "sent") return false;
      if (preparationFilter === "draft" && prepState.key !== "draft") return false;
      if (preparationFilter === "unprepared" && prepState.key !== "none") return false;

      if (!query) return true;

      return [
        subject.name,
        subject.code,
        subject.label,
        lecture.scheduleClassLabel,
        getSlotLabel(lecture),
      ].some((value) => normalizeText(value).includes(query));
    });
  }, [enrichedLectures, search, subjectFilter, classFilter, preparationFilter]);

  const visibleDays = useMemo(() => {
    const base = DAYS.slice(0, 5);
    const extra = DAYS.slice(5).filter(
      (day) =>
        enrichedLectures.some((lecture) => lecture.scheduleDayKey === day.key) ||
        (dutyDays?.[day.key]?.slots?.length ?? 0) > 0
    );
    return [...base, ...extra];
  }, [enrichedLectures, dutyDays]);

  const lecturesByDay = useMemo(() => {
    const map = new Map(visibleDays.map((day) => [day.key, []]));
    filteredLectures.forEach((lecture) => {
      if (!map.has(lecture.scheduleDayKey)) return;
      map.get(lecture.scheduleDayKey).push(lecture);
    });
    map.forEach((items) => items.sort((a, b) => a.scheduleSlot - b.scheduleSlot));
    return map;
  }, [filteredLectures, visibleDays]);

  const coverSlotsByDay = useMemo(() => {
    const map = new Map(visibleDays.map((day) => [day.key, []]));
    const query = normalizeText(search);
    const hasStructuredFilter =
      Boolean(subjectFilter) || Boolean(classFilter) || preparationFilter !== "all";

    visibleDays.forEach((day) => {
      const covers = (dutyDays?.[day.key]?.slots ?? [])
        .filter((slot) => slot?.kind === "cover")
        .filter((slot) => {
          if (isPreparationMode || hasStructuredFilter) return false;
          if (!query) return true;
          return [
            slot?.subjectName,
            slot?.className,
            slot?.roomNumber,
            slot?.coveringFor,
            `الحصة ${slot?.slot ?? ""}`,
          ].some((value) => normalizeText(value).includes(query));
        })
        .sort((a, b) => Number(a?.slot) - Number(b?.slot));

      map.set(day.key, covers);
    });

    return map;
  }, [
    visibleDays,
    dutyDays,
    search,
    subjectFilter,
    classFilter,
    preparationFilter,
    isPreparationMode,
  ]);

  const displayedDays = useMemo(() => {
    if (!isPreparationMode) return visibleDays;
    return visibleDays.filter((day) => (lecturesByDay.get(day.key) || []).length > 0);
  }, [isPreparationMode, visibleDays, lecturesByDay]);

  const scheduleSlots = useMemo(() => {
    const slots = new Set();
    displayedDays.forEach((day) => {
      (lecturesByDay.get(day.key) || []).forEach((lecture) => {
        const slot = Number(lecture?.scheduleSlot);
        if (Number.isFinite(slot) && slot > 0) slots.add(slot);
      });
      (coverSlotsByDay.get(day.key) || []).forEach((cover) => {
        const slot = Number(cover?.slot);
        if (Number.isFinite(slot) && slot > 0) slots.add(slot);
      });
    });
    return Array.from(slots).sort((a, b) => a - b);
  }, [displayedDays, lecturesByDay, coverSlotsByDay]);

  const visibleCoverCount = useMemo(
    () =>
      Array.from(coverSlotsByDay.values()).reduce(
        (total, slots) => total + slots.length,
        0
      ),
    [coverSlotsByDay]
  );

  const preparationCounts = useMemo(
    () => computePreparationCounts(enrichedLectures),
    [enrichedLectures]
  );

  const todayLectures = enrichedLectures.filter(
    (lecture) => lecture.scheduleDayKey === todayKey
  );
  const todayDuty = dutyDays?.[todayKey] ?? null;
  const todayCoverCount = Number(
    todayDuty?.stats?.cover ??
      (todayDuty?.slots ?? []).filter((slot) => slot?.kind === "cover").length
  );
  const todayExcusedCount = Number(
    todayDuty?.stats?.excused ??
      (todayDuty?.slots ?? []).filter(
        (slot) => slot?.kind === "own" && slot?.excusedByLeave
      ).length
  );

  const todaySupervisorInfo = useMemo(() => {
    const entries = getDutySupervisorEntries(todaySupervisorAssignment);
    const currentIds = new Set(
      [
        teacherId,
        currentUser?._id,
        currentUser?.id,
        currentUser?.teacherId,
        currentUser?.teacher,
        authRoot?.teacherId,
        authRoot?.teacher,
        authRoot?.user?._id,
        authRoot?.user?.id,
      ]
        .map(normalizeId)
        .filter(Boolean)
    );

    const isAssigned = entries.some((entry) =>
      entry.ids.some((id) => currentIds.has(id))
    );
    const names = Array.from(
      new Set(entries.map((entry) => entry.name).filter(Boolean))
    );
    const currentTeacherName = String(
      currentUser?.name || currentUser?.fullName || ""
    ).trim();

    return {
      isAssigned,
      names:
        names.length > 0
          ? names
          : isAssigned && currentTeacherName
            ? [currentTeacherName]
            : [],
      notes: String(todaySupervisorAssignment?.notes || "").trim(),
    };
  }, [todaySupervisorAssignment, teacherId, currentUser, authRoot]);

  const openPreparation = (lecture) => {
    const targetPath = buildPreparationTargetPath(lecture, {
      isPreparationMode,
      weekStart,
    });
    if (!targetPath) {
      toast.error("تعذر تحديد الحصة المختارة");
      return;
    }
    navigate(targetPath);
  };

  const closePreparationDialog = () => {
    if (submittingPreparation) return;
    setSelectedLecture(null);
    setUploadedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const choosePreparationFile = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setUploadedFile(null);
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      toast.error("ملف التحضير يجب أن يكون بصيغة PDF");
      event.target.value = "";
      setUploadedFile(null);
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error("حجم ملف التحضير يجب ألا يتجاوز 20 ميجابايت");
      event.target.value = "";
      setUploadedFile(null);
      return;
    }

    setUploadedFile(file);
  };

  const submitPreparationFromSchedule = async () => {
    const lectureId = getLectureId(selectedLecture);
    if (!lectureId) {
      toast.error("تعذر تحديد الحصة المختارة");
      return;
    }
    if (!uploadedFile) {
      toast.error("اختر ملف التحضير أولًا");
      return;
    }

    try {
      setSubmittingPreparation(true);
      const formData = new FormData();
      formData.append("lecture", lectureId);
      formData.append("weekOf", formatLocalDate(weekStart));
      formData.append("files", uploadedFile);

      const response = await addPreparation(formData);
      if (isFailedResponse(response)) {
        toast.error(getErrorMessage(response, "تعذر حفظ ملف التحضير"));
        return;
      }

      toast.success("تم حفظ التحضير بنجاح");
      setSelectedLecture(null);
      setUploadedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await loadSchedule({ silent: true });
    } catch (submitError) {
      toast.error(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "تعذر حفظ ملف التحضير"
      );
    } finally {
      setSubmittingPreparation(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setSubjectFilter("");
    setClassFilter("");
    setPreparationFilter("all");
  };

  return {
    isPreparationMode,
    weekStart,
    todayKey,
    isCurrentWeek,
    changeWeek,
    goToCurrentWeek,
    loading,
    refreshing,
    error,
    loadSchedule,
    search,
    setSearch,
    subjectFilter,
    setSubjectFilter,
    classFilter,
    setClassFilter,
    preparationFilter,
    setPreparationFilter,
    clearFilters,
    subjectOptions,
    classOptions,
    enrichedLectures,
    filteredLectures,
    displayedDays,
    lecturesByDay,
    coverSlotsByDay,
    scheduleSlots,
    visibleCoverCount,
    preparationCounts,
    preparedCount: preparationCounts.sent,
    todayLectures,
    todayCoverCount,
    todayExcusedCount,
    todaySupervisorInfo,
    openPreparation,
    selectedLecture,
    uploadedFile,
    submittingPreparation,
    fileInputRef,
    closePreparationDialog,
    choosePreparationFile,
    submitPreparationFromSchedule,
  };
}
