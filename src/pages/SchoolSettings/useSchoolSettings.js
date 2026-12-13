import { useEffect, useMemo, useState } from "react";
import { useAuthUser } from "react-auth-kit";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

import { fetchNationalities } from "@/APIs/school/nationalities";
import {
  fetchSchoolSettings,
  updateSchoolSettings,
} from "@/APIs/school/schoolSettings";
import { detectStaffAttendanceIp } from "@/APIs/school/staffAttendance";
import { requestBrowserLocation } from "@/utils/geolocation";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  DEFAULT_PASSING_GRADE,
  DEFAULT_PERIODS_PER_DAY,
  buildSchoolSettingsUpdatePayload,
  createDefaultWorkSchedule,
  createInitialSchoolSettings,
  extractNationalityOptions,
  extractSettings,
  getErrorMessage,
  getFirstWorkingStartTime,
  getLoadErrorMessage,
  getLocalNationalities,
  getResponseError,
  isValidAttendanceLocation,
  isValidPassingGrade,
  isValidPeriodsPerDay,
  normalizeCoordinate,
  normalizeNationalityCodes,
  normalizeNetworkIps,
  normalizePassingGrade,
  normalizePeriodsPerDay,
  normalizeWorkSchedule,
  normalizeWorkStartTime,
  sameAttendanceLocation,
  sameNetworkIps,
  sameStringArray,
  sameWorkSchedule,
  validateWorkSchedule,
} from "./schoolSettings.logic";

export const useSchoolSettings = () => {
  // The key is schoolSettings; "settings" matched no permission, so an
  // assistant granted the page never saw the save button.
  const settingsPermissions = usePermissions("schoolSettings");

  // The attendance geofence, school network, timezone and work schedule are
  // the owner's and the school director's: the server refuses them from anyone
  // else (403), and a save that carried them would fail whole — the passing
  // grade included. Others see them, unchanged and unsent.
  const getAuthUser = useAuthUser();
  const authState = getAuthUser?.() || {};
  const accountRole = String(
    authState?.user?.role || authState?.role || ""
  ).toUpperCase();
  const canEditAttendanceSettings =
    accountRole === "OWNER" || accountRole === "SUPERVISOR";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm({
    defaultValues: createInitialSchoolSettings(),
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [detectingIp, setDetectingIp] = useState(false);
  const [newIp, setNewIp] = useState("");
  const [nationalityOptions, setNationalityOptions] = useState([]);
  const [nationalitiesLoading, setNationalitiesLoading] = useState(false);
  const [nationalitiesError, setNationalitiesError] = useState("");
  const [savedSettings, setSavedSettings] = useState(createInitialSchoolSettings);
  const [loadError, setLoadError] = useState("");

  const currentValue = normalizePassingGrade(watch("defaultPassingGrade"));
  const currentWorkStartTime = normalizeWorkStartTime(watch("workStartTime"));
  const currentPeriodsPerDay = normalizePeriodsPerDay(watch("periodsPerDay"));
  const currentWorkSchedule = normalizeWorkSchedule(
    watch("workSchedule"),
    currentWorkStartTime,
    currentPeriodsPerDay
  );
  const currentTimezone =
    String(watch("timezone") || "Asia/Riyadh").trim() || "Asia/Riyadh";
  const currentLocationLat = watch("locationLat");
  const currentLocationLng = watch("locationLng");
  const currentRadius = Number(watch("checkInRadiusMeters") || 150);
  const currentNetworkIps = normalizeNetworkIps(watch("schoolNetworkIps"));
  const currentLocationIsValid = isValidAttendanceLocation(
    currentLocationLat,
    currentLocationLng
  );

  const workingDaysCount = currentWorkSchedule.filter(
    (item) => item.isWorkingDay
  ).length;

  const weeklySlots = currentWorkSchedule.reduce(
    (total, item) =>
      item.isWorkingDay ? total + Number(item.periodsPerDay || 0) : total,
    0
  );

  const currentLocalNationalities = normalizeNationalityCodes(
    watch("localNationalities") || []
  );

  const selectedNationalityOptions = useMemo(
    () =>
      currentLocalNationalities.map(
        (code) =>
          nationalityOptions.find((option) => option.code === code) || {
            code,
            label: code,
          }
      ),
    [currentLocalNationalities, nationalityOptions]
  );

  const hasChanges = useMemo(
    () =>
      currentValue !== savedSettings.defaultPassingGrade ||
      !sameWorkSchedule(currentWorkSchedule, savedSettings.workSchedule) ||
      currentTimezone !== savedSettings.timezone ||
      !sameAttendanceLocation(
        currentLocationLat,
        currentLocationLng,
        savedSettings.locationLat,
        savedSettings.locationLng
      ) ||
      currentRadius !== savedSettings.checkInRadiusMeters ||
      !sameNetworkIps(currentNetworkIps, savedSettings.schoolNetworkIps) ||
      !sameStringArray(
        currentLocalNationalities,
        savedSettings.localNationalities
      ),
    [
      currentValue,
      currentWorkSchedule,
      currentTimezone,
      currentLocationLat,
      currentLocationLng,
      currentRadius,
      currentNetworkIps,
      currentLocalNationalities,
      savedSettings,
    ]
  );

  useEffect(() => {
    let active = true;

    const loadPage = async () => {
      setLoading(true);
      setNationalitiesLoading(true);
      setLoadError("");
      setNationalitiesError("");

      const [settingsResult, nationalitiesResult] = await Promise.allSettled([
        fetchSchoolSettings(),
        fetchNationalities(),
      ]);

      if (!active) return;

      let nextPassingGrade = DEFAULT_PASSING_GRADE;
      let nextPeriodsPerDay = DEFAULT_PERIODS_PER_DAY;
      let nextWorkStartTime = "";
      let nextWorkSchedule = createDefaultWorkSchedule();
      let nextTimezone = "Asia/Riyadh";
      let nextLocationLat = "";
      let nextLocationLng = "";
      let nextCheckInRadiusMeters = 150;
      let nextSchoolNetworkIps = [];
      let nextLocalNationalities = [];

      if (settingsResult.status === "fulfilled") {
        const response = settingsResult.value;

        if (response?.status === false) {
          const message = getResponseError(
            response,
            "تعذر تحميل إعدادات المدرسة"
          );

          setLoadError(
            String(message).toLowerCase().includes("cannot get")
              ? "إعدادات المدرسة غير مفعلة في نسخة الباك الحالية. يتم عرض القيم الافتراضية مؤقتًا لحين إضافة الـ Endpoint."
              : message
          );
        } else {
          const settings = extractSettings(response);

          nextPassingGrade = normalizePassingGrade(
            settings?.defaultPassingGrade ?? DEFAULT_PASSING_GRADE
          );
          nextPeriodsPerDay = normalizePeriodsPerDay(
            settings?.periodsPerDay ?? DEFAULT_PERIODS_PER_DAY
          );
          nextWorkStartTime = normalizeWorkStartTime(settings?.workStartTime);
          nextWorkSchedule = normalizeWorkSchedule(
            settings?.workSchedule,
            nextWorkStartTime,
            nextPeriodsPerDay
          );
          nextTimezone =
            String(settings?.timezone || "Asia/Riyadh").trim() || "Asia/Riyadh";

          if (
            isValidAttendanceLocation(
              settings?.location?.lat,
              settings?.location?.lng
            )
          ) {
            nextLocationLat = String(settings.location.lat);
            nextLocationLng = String(settings.location.lng);
          }

          const savedRadius = Number(settings?.checkInRadiusMeters);
          nextCheckInRadiusMeters =
            Number.isFinite(savedRadius) &&
            savedRadius >= 20 &&
            savedRadius <= 2000
              ? savedRadius
              : 150;

          nextSchoolNetworkIps = normalizeNetworkIps(
            settings?.schoolNetworkIps
          );
          nextLocalNationalities = getLocalNationalities(settings);
        }
      } else {
        setLoadError(getLoadErrorMessage(settingsResult.reason));
      }

      if (nationalitiesResult.status === "fulfilled") {
        const response = nationalitiesResult.value;

        if (response?.status === false) {
          setNationalitiesError(
            getResponseError(response, "تعذر تحميل قائمة الجنسيات")
          );
        } else {
          const options = extractNationalityOptions(response);
          setNationalityOptions(options);

          if (!options.length) {
            setNationalitiesError(
              "تم استدعاء /nationalities لكن الاستجابة لا تحتوي قائمة جنسيات قابلة للعرض."
            );
          }
        }
      } else {
        setNationalitiesError(
          getErrorMessage(
            nationalitiesResult.reason,
            "تعذر تحميل قائمة الجنسيات"
          )
        );
      }

      const normalizedSettings = {
        defaultPassingGrade: nextPassingGrade,
        periodsPerDay: nextPeriodsPerDay,
        workStartTime: getFirstWorkingStartTime(
          nextWorkSchedule,
          nextWorkStartTime
        ),
        workSchedule: nextWorkSchedule,
        timezone: nextTimezone,
        locationLat: nextLocationLat,
        locationLng: nextLocationLng,
        checkInRadiusMeters: nextCheckInRadiusMeters,
        schoolNetworkIps: nextSchoolNetworkIps,
        localNationalities: nextLocalNationalities,
      };

      reset(normalizedSettings);
      setSavedSettings(normalizedSettings);
      setNationalitiesLoading(false);
      setLoading(false);
    };

    loadPage();

    return () => {
      active = false;
    };
  }, [reset]);

  useEffect(() => {
    if (!savedSettings.localNationalities.length) {
      return;
    }

    setNationalityOptions((currentOptions) => {
      const map = new Map(
        currentOptions.map((option) => [option.code, option])
      );

      savedSettings.localNationalities.forEach((code) => {
        if (!map.has(code)) {
          map.set(code, { code, label: code });
        }
      });

      return Array.from(map.values());
    });
  }, [savedSettings.localNationalities]);

  const updateGradeValue = (value) => {
    setValue("defaultPassingGrade", normalizePassingGrade(value), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const updateLocalNationalities = (options) => {
    const codes = normalizeNationalityCodes(
      options.map((option) => option?.code)
    );

    setValue("localNationalities", codes, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const updateWorkScheduleDay = (day, changes) => {
    const nextSchedule = currentWorkSchedule.map((item) => {
      if (item.day !== day) {
        return item;
      }

      const next = { ...item, ...changes };

      if (!next.isWorkingDay) {
        return {
          ...next,
          startTime: null,
          endTime: null,
          periodsPerDay: null,
        };
      }

      return {
        ...next,
        startTime: normalizeWorkStartTime(next.startTime) || "07:00",
        endTime: normalizeWorkStartTime(next.endTime) || "14:00",
        periodsPerDay: normalizePeriodsPerDay(
          next.periodsPerDay ?? currentPeriodsPerDay
        ),
      };
    });

    setValue("workSchedule", nextSchedule, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleUseMyLocation = async () => {
    setLocating(true);

    try {
      const { lat, lng } = await requestBrowserLocation();

      if (!isValidAttendanceLocation(lat, lng)) {
        toast.error(
          "المتصفح أعاد موقعًا غير صالح. تأكد من تشغيل خدمة الموقع ثم حاول مرة أخرى."
        );
        return;
      }

      setValue("locationLat", String(lat), { shouldDirty: true });
      setValue("locationLng", String(lng), { shouldDirty: true });
      toast.success("تم التقاط موقع المدرسة الحالي");
    } catch (error) {
      toast.error(
        error?.message ||
          "تعذر التقاط الموقع. تأكد من السماح للمتصفح باستخدام الموقع."
      );
    } finally {
      setLocating(false);
    }
  };

  const handleDetectIp = async () => {
    setDetectingIp(true);
    const response = await detectStaffAttendanceIp();
    setDetectingIp(false);

    if (response?.status === false) {
      toast.error(response?.message || "تعذر اكتشاف عنوان الشبكة الحالي");
      return;
    }

    const ip = String(response?.data?.ip || response?.ip || "").trim();
    if (!ip) {
      toast.error("لم يرجع السيرفر عنوان IP صالحًا");
      return;
    }

    const nextIps = normalizeNetworkIps([ip, ...currentNetworkIps]);
    setValue("schoolNetworkIps", nextIps, { shouldDirty: true });
    toast.success(`تم اكتشاف ${ip}`);
  };

  const addManualIp = () => {
    const value = newIp.trim();
    if (!value) return;

    if (currentNetworkIps.includes(value)) {
      toast.info("عنوان الشبكة موجود بالفعل");
      return;
    }

    setValue(
      "schoolNetworkIps",
      normalizeNetworkIps([...currentNetworkIps, value]),
      { shouldDirty: true }
    );
    setNewIp("");
  };

  const removeNetworkIp = (ip) => {
    setValue(
      "schoolNetworkIps",
      currentNetworkIps.filter((item) => item !== ip),
      { shouldDirty: true }
    );
  };

  const onSubmit = async (formData) => {
    const defaultPassingGrade = normalizePassingGrade(
      formData.defaultPassingGrade
    );
    const periodsPerDay = normalizePeriodsPerDay(formData.periodsPerDay);
    const workSchedule = normalizeWorkSchedule(
      formData.workSchedule,
      formData.workStartTime,
      periodsPerDay
    );
    const workStartTime = getFirstWorkingStartTime(
      workSchedule,
      formData.workStartTime
    );
    const localNationalities = normalizeNationalityCodes(
      formData.localNationalities
    );
    const timezone =
      String(formData.timezone || "Asia/Riyadh").trim() || "Asia/Riyadh";
    const locationLat = normalizeCoordinate(formData.locationLat);
    const locationLng = normalizeCoordinate(formData.locationLng);
    const checkInRadiusMeters = Number(formData.checkInRadiusMeters);
    const schoolNetworkIps = normalizeNetworkIps(formData.schoolNetworkIps);
    const hasAnyLocationValue =
      String(formData.locationLat ?? "").trim() !== "" ||
      String(formData.locationLng ?? "").trim() !== "";
    const hasValidLocation = isValidAttendanceLocation(
      locationLat,
      locationLng
    );

    if (!isValidPassingGrade(defaultPassingGrade)) {
      toast.error("درجة النجاح الافتراضية يجب أن تكون من 0 إلى 100");
      return;
    }

    if (!isValidPeriodsPerDay(periodsPerDay)) {
      toast.error("عدد الحصص في اليوم يجب أن يكون رقمًا صحيحًا من 1 إلى 10");
      return;
    }

    const workScheduleError = validateWorkSchedule(workSchedule);

    if (workScheduleError) {
      toast.error(workScheduleError);
      return;
    }

    if (!timezone) {
      toast.error("حدد المنطقة الزمنية للمدرسة");
      return;
    }

    if (
      !Number.isFinite(checkInRadiusMeters) ||
      checkInRadiusMeters < 20 ||
      checkInRadiusMeters > 2000
    ) {
      toast.error("نصف قطر تسجيل الحضور يجب أن يكون بين 20 و2000 متر");
      return;
    }

    if (hasAnyLocationValue && !hasValidLocation) {
      toast.error(
        "إحداثيات موقع المدرسة غير صالحة. أدخل Latitude وLongitude صحيحين ولا تستخدم 0,0."
      );
      return;
    }

    if (localNationalities.length === 0) {
      toast.error("اختر جنسية محلية واحدة على الأقل");
      return;
    }

    const availableCodes = new Set(
      nationalityOptions.map((option) => option.code)
    );

    const invalidCodes = localNationalities.filter(
      (code) => availableCodes.size > 0 && !availableCodes.has(code)
    );

    if (invalidCodes.length) {
      toast.error(`يوجد كود جنسية غير صالح: ${invalidCodes.join(", ")}`);
      return;
    }

    if (!hasChanges) {
      toast.info("لا توجد تغييرات جديدة للحفظ");
      return;
    }

    setSaving(true);

    try {
      const response = await updateSchoolSettings(
        buildSchoolSettingsUpdatePayload({
          defaultPassingGrade,
          localNationalities,
          canEditAttendanceSettings,
          periodsPerDay,
          workSchedule,
          workStartTime,
          timezone,
          checkInRadiusMeters,
          schoolNetworkIps,
          hasValidLocation,
          locationLat,
          locationLng,
        })
      );

      if (response?.status === false) {
        toast.error(getResponseError(response, "تعذر حفظ إعدادات المدرسة"));
        return;
      }

      const updatedSettings = extractSettings(response);

      const nextWorkSchedule = normalizeWorkSchedule(
        workSchedule,
        workStartTime,
        periodsPerDay
      );

      const nextSettings = {
        defaultPassingGrade: normalizePassingGrade(
          updatedSettings?.defaultPassingGrade ?? defaultPassingGrade
        ),
        periodsPerDay: normalizePeriodsPerDay(periodsPerDay),
        workStartTime: getFirstWorkingStartTime(
          nextWorkSchedule,
          workStartTime
        ),
        workSchedule: nextWorkSchedule,
        timezone:
          String(updatedSettings?.timezone || timezone).trim() || timezone,
        locationLat: isValidAttendanceLocation(
          updatedSettings?.location?.lat ?? locationLat,
          updatedSettings?.location?.lng ?? locationLng
        )
          ? String(updatedSettings?.location?.lat ?? locationLat)
          : "",
        locationLng: isValidAttendanceLocation(
          updatedSettings?.location?.lat ?? locationLat,
          updatedSettings?.location?.lng ?? locationLng
        )
          ? String(updatedSettings?.location?.lng ?? locationLng)
          : "",
        checkInRadiusMeters:
          Number(
            updatedSettings?.checkInRadiusMeters ?? checkInRadiusMeters
          ) || checkInRadiusMeters,
        schoolNetworkIps: normalizeNetworkIps(
          updatedSettings?.schoolNetworkIps ?? schoolNetworkIps
        ),
        localNationalities: normalizeNationalityCodes(
          updatedSettings?.localNationalities ??
            updatedSettings?.localNationalityCodes ??
            localNationalities
        ),
      };

      reset(nextSettings);
      setSavedSettings(nextSettings);
      setLoadError("");

      toast.success("تم حفظ إعدادات المدرسة بنجاح");
    } catch (error) {
      toast.error(getErrorMessage(error, "تعذر حفظ إعدادات المدرسة"));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    reset(savedSettings);
  };

  return {
    settingsPermissions,
    canEditAttendanceSettings,
    register,
    handleSubmit,
    errors,
    setValue,
    loading,
    saving,
    locating,
    detectingIp,
    newIp,
    setNewIp,
    nationalityOptions,
    nationalitiesLoading,
    nationalitiesError,
    savedSettings,
    loadError,
    currentValue,
    currentWorkSchedule,
    currentTimezone,
    currentLocationLat,
    currentLocationLng,
    currentRadius,
    currentNetworkIps,
    currentLocationIsValid,
    workingDaysCount,
    weeklySlots,
    currentLocalNationalities,
    selectedNationalityOptions,
    hasChanges,
    updateGradeValue,
    updateLocalNationalities,
    updateWorkScheduleDay,
    handleUseMyLocation,
    handleDetectIp,
    addManualIp,
    removeNetworkIp,
    onSubmit,
    handleReset,
  };
};
