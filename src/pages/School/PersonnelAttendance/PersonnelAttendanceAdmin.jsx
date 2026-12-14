import { getRoleLabel } from "@/shared/auth/roleLabels";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  AssessmentRounded,
  GpsFixedRounded,
  RefreshRounded,
  SettingsRounded,
} from "@mui/icons-material";
import { useAuthUser } from "react-auth-kit";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";
import usePermissions from "@/utils/hooks/usePermissions";
import { fetchActiveAcademicYear } from "@/APIs/school/academicYears";
import { fetchTerms } from "@/APIs/school/terms";

import {
  PAGE_LIMIT,
  absenceBand,
  attendanceBand,
  buildEditAttendancePayload,
  dailyAbsenceRate,
  extractAbsentList,
  extractAttendancePage,
  extractAttendanceSummary,
  extractDirectoryList,
  extractSettings,
  filterVisibleRecords,
  formatTimeForInput,
  getRecordId,
  isFailed,
  isValidSchoolLocation,
  localMonthStartKey,
  localTodayKey,
  normalizeId,
  pageCardSx,
  pct,
  zonedDateKey,
  zonedLocalToIso,
  zonedMonthStartKey,
} from "./attendanceAdmin.logic";
import { AbsentBanner, Tiles } from "./components/AttendanceWidgets";
import AttendanceSettingsTab from "./components/AttendanceSettingsTab";
import DailyLogTable from "./components/DailyLogTable";
import TeacherSummarySection from "./components/TeacherSummarySection";
import StaffSummarySection from "./components/StaffSummarySection";
import {
  AbsenceDaysDialog,
  DeleteAttendanceDialog,
  EditAttendanceDialog,
  ManualAttendanceDialog,
} from "./components/AttendanceDialogs";

const createEmptyManualForm = (config, timezone) => ({
  [config.personFieldKey]: "",
  date: config.useDailyDatePicker ? localTodayKey() : zonedDateKey(timezone),
  checkInAt: "07:45",
  ...(config.allowManualCheckOut ? { checkOutAt: "" } : {}),
  notes: "",
});

export default function PersonnelAttendanceAdmin({ config }) {
  const isTeacher = config.mode === "teacher";
  const navigate = useNavigate();
  const location = useLocation();
  const getAuthUser = useAuthUser();
  const authState = getAuthUser?.();
  const currentUser = authState?.user || authState || {};
  const adminName = currentUser?.name || currentUser?.fullName || "الإدارة";
  const currentUserId = normalizeId(
    currentUser?.userId ||
      currentUser?._id ||
      currentUser?.id ||
      currentUser?.sub ||
      ""
  );
  const currentRole = String(currentUser?.role || authState?.role || "")
    .trim()
    .toUpperCase();

  // Enabling self check-in is the owner's and the school director's:
  // the server refuses the flag from anyone else (403). An assistant
  // opens straight on the daily log.
  const canConfigureAttendance = ["OWNER", "SUPERVISOR"].includes(currentRole);
  const permissions = usePermissions(config.permissionModule);
  const canCreateRecords = Boolean(permissions.add);
  const canEditRecords = Boolean(permissions.edit);
  const canDeleteRecords = Boolean(permissions.delete);

  const [tab, setTab] = useState(() => (canConfigureAttendance ? 0 : 1));
  const [timezone, setTimezone] = useState("Asia/Riyadh");

  // Teacher-mode daily date & stats
  const [dailyDate, setDailyDate] = useState(localTodayKey);
  const [dailyStats, setDailyStats] = useState(null);
  const [overview, setOverview] = useState(null);
  const [termReady, setTermReady] = useState(() => !config.useTermDefaultRange);
  const [tableTeacher, setTableTeacher] = useState("");

  // Settings
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [checkInEnabled, setCheckInEnabled] = useState(false);
  const [schoolLocationConfigured, setSchoolLocationConfigured] = useState(false);

  // Admin list
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [staffFilter, setStaffFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [absentList, setAbsentList] = useState([]);
  const [absentDayInfo, setAbsentDayInfo] = useState({
    isWorkingDay: true,
    message: "",
  });
  const [showAbsent, setShowAbsent] = useState(false);
  const [directory, setDirectory] = useState([]);

  // Summary report
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryLoaded, setSummaryLoaded] = useState(false);
  const [summaryRows, setSummaryRows] = useState([]);
  const [absenceDays, setAbsenceDays] = useState(null);
  const [summaryTotalCount, setSummaryTotalCount] = useState(0);
  const [summaryWorkingDays, setSummaryWorkingDays] = useState(0);
  const [summaryRange, setSummaryRange] = useState(() =>
    isTeacher
      ? {
          dateFrom: localMonthStartKey(),
          dateTo: localTodayKey(),
          teacherId: "",
        }
      : {
          dateFrom: zonedMonthStartKey("Asia/Riyadh"),
          dateTo: zonedDateKey("Asia/Riyadh"),
          staffId: "",
          role: "",
        }
  );

  // Manual create
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualForm, setManualForm] = useState(() =>
    createEmptyManualForm(config, "Asia/Riyadh")
  );

  // Edit
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editForm, setEditForm] = useState({ checkInAt: "", checkOutAt: "", notes: "" });

  // Delete
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const today = useMemo(
    () => (isTeacher ? localTodayKey() : zonedDateKey(timezone)),
    [isTeacher, timezone]
  );

  useEffect(() => {
    if (!config.supportsQueryParams) return;
    const query = new URLSearchParams(location.search);
    if (query.get("tab") === "report") {
      setTab(2);
      setTableTeacher(query.get("teacherId") || "");
    }
    if (query.get("tab") === "daily") {
      setTab(1);
      setDailyDate(query.get("date") || localTodayKey());
    }
  }, [config.supportsQueryParams, location.search]);

  useEffect(() => {
    if (!config.api.fetchTodayStats) return undefined;
    let active = true;
    setDailyStats(null);
    config.api.fetchTodayStats(dailyDate).then((r) => {
      if (active && r?.status !== false) setDailyStats(r?.data ?? r);
    });
    return () => {
      active = false;
    };
  }, [config.api, dailyDate]);

  useEffect(() => {
    if (!config.useTermDefaultRange) return undefined;
    let active = true;
    (async () => {
      try {
        const year = await fetchActiveAcademicYear();
        const y = year?.data?.academicYear ?? year?.data;
        const id = y?._id || y?.id;
        if (!id) return;
        const result = await fetchTerms(id);
        const terms = Array.isArray(result?.data)
          ? result.data
          : result?.data?.data || result?.data?.terms || [];
        const currentToday = localTodayKey();
        const term = terms.find(
          (t) =>
            String(t.startDate || "").slice(0, 10) <= currentToday &&
            String(t.endDate || "").slice(0, 10) >= currentToday
        );
        if (active && term?.startDate) {
          setSummaryRange((r) => ({
            ...r,
            dateFrom: String(term.startDate).slice(0, 10),
            dateTo: currentToday,
          }));
        }
      } finally {
        if (active) setTermReady(true);
      }
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [config.useTermDefaultRange]);

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true);

    const response = await config.api.fetchSettings();
    if (response?.status === false) {
      toast.error(response?.message || "تعذر تحميل إعدادات المدرسة");
      setSettingsLoading(false);
      return;
    }

    const settings = extractSettings(response);
    setCheckInEnabled(Boolean(settings?.[config.settingsFlagKey]));
    setSchoolLocationConfigured(isValidSchoolLocation(settings?.location));

    const nextTimezone = settings?.timezone || "Asia/Riyadh";
    setTimezone(nextTimezone);
    if (config.syncSummaryRangeOnTimezone) {
      setSummaryRange((current) => ({
        ...current,
        dateFrom: zonedMonthStartKey(nextTimezone),
        dateTo: zonedDateKey(nextTimezone),
      }));
    }

    setSettingsLoading(false);
  }, [config.api, config.settingsFlagKey, config.syncSummaryRangeOnTimezone]);

  const loadDirectory = useCallback(async () => {
    const response = await config.api.fetchDirectory();
    if (response?.status === false) {
      if (config.labels.loadDirectoryError) {
        toast.error(response?.message || config.labels.loadDirectoryError);
      }
      return;
    }
    setDirectory(extractDirectoryList(response, config.directoryExtractKey));
  }, [config.api, config.directoryExtractKey, config.labels.loadDirectoryError]);

  const absentDate = config.useDailyDatePicker ? dailyDate : today;

  const loadAbsent = useCallback(async () => {
    const response = await config.api.fetchAbsent({ date: absentDate });
    if (response?.status === false) return;

    const absentData = extractAbsentList(response, {
      listKey: config.absentExtractKey,
      fallbackToArray: config.absentFallbackToArray,
    });

    setAbsentList(absentData.items);
    setAbsentDayInfo({
      isWorkingDay: absentData.isWorkingDay,
      message: absentData.message,
    });

    if (!absentData.isWorkingDay) {
      setShowAbsent(false);
    }
  }, [absentDate, config.absentExtractKey, config.absentFallbackToArray, config.api]);

  const loadRecords = useCallback(async () => {
    setRecordsLoading(true);

    const params = config.useDailyDatePicker
      ? {
          page,
          limit: PAGE_LIMIT,
          dateFrom: dailyDate,
          dateTo: dailyDate,
          ...(filter === "manual" ? { method: "manual" } : {}),
        }
      : {
          page,
          limit: PAGE_LIMIT,
          ...(filter === "manual" ? { method: "manual" } : {}),
          ...(filter === "today" ? { date: today } : {}),
          ...(staffFilter ? { staffId: staffFilter } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
        };

    const response = await config.api.fetchRecords(params);

    if (response?.status === false) {
      toast.error(response?.message || config.labels.loadRecordsError);
      setRecords([]);
      setMeta({});
      setRecordsLoading(false);
      return;
    }

    const pageData = extractAttendancePage(response);
    setRecords(pageData.rows);
    setMeta(pageData.meta);
    setRecordsLoading(false);
  }, [
    config.api,
    config.labels.loadRecordsError,
    config.useDailyDatePicker,
    dailyDate,
    filter,
    page,
    roleFilter,
    staffFilter,
    today,
  ]);

  const loadSummary = useCallback(async () => {
    const dateFrom = String(summaryRange.dateFrom || "").trim();
    const dateTo = String(summaryRange.dateTo || "").trim();

    if (!dateFrom || !dateTo) {
      toast.error("حدد تاريخ البداية وتاريخ النهاية");
      return;
    }

    if (dateFrom > dateTo) {
      toast.error("تاريخ البداية يجب أن يكون قبل أو مساويًا لتاريخ النهاية");
      return;
    }

    setSummaryLoading(true);

    const params = isTeacher
      ? {
          dateFrom,
          dateTo,
          teacherId: summaryRange.teacherId || undefined,
        }
      : {
          dateFrom,
          dateTo,
          staffId: summaryRange.staffId || undefined,
          role: summaryRange.role || undefined,
        };

    const response = await config.api.fetchSummary(params);

    setSummaryLoading(false);
    setSummaryLoaded(true);

    if (isFailed(response)) {
      if (isTeacher) setOverview(null);
      setSummaryRows([]);
      setSummaryTotalCount(0);
      setSummaryWorkingDays(0);
      toast.error(response?.message || config.labels.loadSummaryError);
      return;
    }

    const summary = extractAttendanceSummary(response, {
      totalKey: config.summaryTotalKey,
    });
    if (isTeacher) setOverview(summary.overview);
    setSummaryRows(summary.rows);
    setSummaryTotalCount(summary.totalCount);
    setSummaryWorkingDays(summary.workingDays);
  }, [config.api, config.labels.loadSummaryError, config.summaryTotalKey, isTeacher, summaryRange]);

  useEffect(() => {
    loadSettings();
    loadDirectory();
  }, [loadSettings, loadDirectory]);

  useEffect(() => {
    loadRecords();
    loadAbsent();
  }, [loadRecords, loadAbsent]);

  useEffect(() => {
    if (tab === 2 && termReady && !summaryLoaded) {
      loadSummary();
    }
  }, [tab, termReady, summaryLoaded, loadSummary]);

  const visibleRecords = useMemo(
    () => filterVisibleRecords(records, filter, config.useDailyDatePicker ? dailyDate : today),
    [records, filter, config.useDailyDatePicker, dailyDate, today]
  );

  const totalPages = Math.max(
    1,
    Number(meta?.totalPages || meta?.pages || meta?.lastPage || 1)
  );

  const saveSettings = async () => {
    if (!canConfigureAttendance) return;
    if (checkInEnabled && !schoolLocationConfigured) {
      toast.error(config.labels.settings.missingLocationError);
      return;
    }

    setSettingsSaving(true);

    const response = await config.api.updateSettings({
      [config.settingsFlagKey]: checkInEnabled,
    });

    setSettingsSaving(false);

    if (response?.status === false) {
      toast.error(response?.message || config.labels.settings.saveError);
      return;
    }

    toast.success(config.labels.settings.saveSuccess);
    await loadSettings();
  };

  const openManualDialog = () => {
    setManualForm(createEmptyManualForm(config, timezone));
    setManualOpen(true);
  };

  const createManualRecord = async () => {
    const selectedPersonId = manualForm[config.personFieldKey];
    if (!selectedPersonId) {
      toast.error(config.labels.selectPersonError);
      return;
    }

    if (
      config.preventSelfActions &&
      currentUserId &&
      normalizeId(selectedPersonId) === currentUserId
    ) {
      toast.error("لا يمكن تسجيل حضورك يدويًا من شاشة الإدارة");
      return;
    }

    if (!manualForm.date || !manualForm.checkInAt) {
      toast.error("حدد التاريخ ووقت الحضور");
      return;
    }

    if (manualForm.date > today) {
      toast.error("لا يمكن تسجيل حضور يدوي بتاريخ مستقبلي");
      return;
    }

    if (
      config.allowManualCheckOut &&
      manualForm.checkOutAt &&
      manualForm.checkOutAt < manualForm.checkInAt
    ) {
      toast.error("وقت الانصراف لا يمكن أن يسبق وقت الحضور");
      return;
    }

    const checkInAt = zonedLocalToIso(manualForm.date, manualForm.checkInAt, timezone);
    if (!config.allowManualCheckOut && !checkInAt) {
      toast.error("وقت الحضور غير صالح");
      return;
    }

    const checkOutAt =
      config.allowManualCheckOut && manualForm.checkOutAt
        ? zonedLocalToIso(manualForm.date, manualForm.checkOutAt, timezone)
        : "";

    setManualSaving(true);
    const response = await config.api.createManual({
      ...manualForm,
      checkInAt,
      ...(checkOutAt ? { checkOutAt } : {}),
    });
    setManualSaving(false);

    if (isFailed(response)) {
      toast.error(response?.message || "تعذر تسجيل الحضور اليدوي");
      return;
    }

    toast.success("تم تسجيل الحضور اليدوي");
    setManualOpen(false);
    await Promise.all([loadRecords(), loadAbsent()]);
  };

  const openEditDialog = (record) => {
    setSelectedRecord(record);
    setEditForm({
      checkInAt: formatTimeForInput(record?.checkInAt, timezone),
      checkOutAt: formatTimeForInput(record?.checkOutAt, timezone),
      notes: record?.notes || "",
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    const id = getRecordId(selectedRecord);
    if (!id) return;

    if (!editForm.checkInAt) {
      toast.error("حدد وقت الحضور");
      return;
    }

    if (editForm.checkOutAt && editForm.checkOutAt < editForm.checkInAt) {
      toast.error("وقت الانصراف لا يمكن أن يسبق وقت الحضور");
      return;
    }

    const payload = buildEditAttendancePayload(selectedRecord, editForm, timezone);

    setEditSaving(true);
    const response = await config.api.updateRecord(id, payload);
    setEditSaving(false);

    if (isFailed(response)) {
      toast.error(response?.message || "تعذر تعديل سجل الحضور");
      return;
    }

    toast.success("تم تعديل سجل الحضور");
    setEditOpen(false);
    setSelectedRecord(null);
    await loadRecords();
  };

  const openDeleteDialog = (record) => {
    setSelectedRecord(record);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    const id = getRecordId(selectedRecord);
    if (!id) return;

    setDeleteSaving(true);
    const response = await config.api.deleteRecord(id);
    setDeleteSaving(false);

    if (isFailed(response)) {
      toast.error(response?.message || "تعذر حذف سجل الحضور");
      return;
    }

    toast.success("تم حذف سجل الحضور");
    setDeleteOpen(false);
    setSelectedRecord(null);
    await Promise.all([loadRecords(), loadAbsent()]);
  };

  const filterChips = (
    <Stack direction="row" flexWrap="wrap" gap={0.7}>
      {[
        ["all", "كل السجلات"],
        ["manual", "يدوي فقط"],
        ["weak", "تحقق جزئي"],
        ["today", config.labels.todayChipLabel],
      ].map(([value, label]) => (
        <Chip
          key={value}
          label={label}
          clickable
          onClick={() => {
            setFilter(value);
            setPage(1);
          }}
          sx={{
            color: filter === value ? "#fff" : "#344054",
            backgroundColor: filter === value ? "#122F4D" : "#fff",
            border: "1px solid rgba(36,74,112,.12)",
            fontWeight: 800,
          }}
        />
      ))}
    </Stack>
  );

  const showPagination =
    filter !== "weak" && !(config.hidePaginationOnTodayFilter && filter === "today");

  const renderLog = () => (
    <Stack spacing={1.5}>
      {config.useDailyDatePicker && (
        <>
          <TextField
            type="date"
            label="تاريخ السجل"
            size="small"
            value={dailyDate}
            onChange={(e) => {
              setDailyDate(e.target.value || localTodayKey());
              setPage(1);
            }}
            InputLabelProps={{ shrink: true }}
          />
          {dailyStats?.isWorkingDay === false ? (
            <Alert severity="info">لا دوام في هذا اليوم</Alert>
          ) : (
            dailyStats?.isWorkingDay === true && (
              <Tiles
                items={[
                  [
                    "الحضور",
                    `${dailyStats.present} من ${dailyStats.expected}`,
                    null,
                    attendanceBand(dailyStats.attendanceRate),
                  ],
                  [
                    "نسبة الحضور",
                    pct(dailyStats.attendanceRate),
                    null,
                    attendanceBand(dailyStats.attendanceRate),
                  ],
                  [
                    "نسبة الغياب",
                    pct(dailyAbsenceRate(dailyStats)),
                    dailyStats.dayEnded ? null : "بعد انتهاء الدوام",
                    absenceBand(dailyAbsenceRate(dailyStats)),
                  ],
                  ["المتأخرون", dailyStats.late],
                  [
                    dailyStats.dayEnded ? "الغائبون" : "لم يسجّلوا بعد",
                    dailyStats.dayEnded ? dailyStats.absent : dailyStats.notCheckedIn,
                    dailyStats.dayEnded ? `${dailyStats.absentExcused ?? 0} بعذر` : null,
                    dailyStats.dayEnded ? "#c0533f" : "#708198",
                  ],
                  ["الانضباط بالموعد", pct(dailyStats.punctualityRate)],
                ]}
              />
            )
          )}
        </>
      )}

      <Paper elevation={0} sx={{ ...pageCardSx, p: { xs: 1.5, md: 2 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="space-between"
          gap={1.2}
        >
          <Box>
            <Typography sx={{ color: "#122F4D", fontSize: 16, fontWeight: 900 }}>
              سجل الحضور اليومي
            </Typography>
            <Typography sx={{ mt: 0.25, color: "#708198", fontSize: 10 }}>
              كل سجل يوضح طريقة التسجيل ونتيجة GPS والشبكة بشكل منفصل.
            </Typography>
          </Box>

          <Stack direction="row" gap={0.7}>
            <Button
              variant="outlined"
              onClick={() => Promise.all([loadRecords(), loadAbsent()])}
              startIcon={<RefreshRounded />}
            >
              تحديث
            </Button>
            {canCreateRecords && (
              <Button
                variant="contained"
                onClick={openManualDialog}
                startIcon={<AddRounded />}
                sx={{
                  color: "#122F4D",
                  backgroundColor: "#F2D792",
                  boxShadow: "none",
                  "&:hover": { backgroundColor: "#E8C96F", boxShadow: "none" },
                }}
              >
                تسجيل حضور يدوي
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      <AbsentBanner
        absentList={absentList}
        absentDayInfo={absentDayInfo}
        showAbsent={showAbsent}
        onToggleShow={() => setShowAbsent((value) => !value)}
        getItemId={config.getPersonId}
        getItemName={config.getPersonName}
        labels={config.labels.absent}
      />

      <Paper elevation={0} sx={{ ...pageCardSx, p: 1.2 }}>
        {isTeacher ? (
          filterChips
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 210px 180px" },
              gap: 1,
              alignItems: "center",
            }}
          >
            {filterChips}

            <TextField
              select
              size="small"
              label="الشخص"
              value={staffFilter}
              onChange={(event) => {
                setStaffFilter(event.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">الكل</MenuItem>
              {directory.map((member, index) => (
                <MenuItem
                  key={config.getPersonId(member) || index}
                  value={config.getPersonId(member)}
                >
                  {config.getPersonName(member)}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="الدور"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">الكل</MenuItem>
              <MenuItem value="MANAGER">{getRoleLabel("MANAGER")}</MenuItem>
              <MenuItem value="SUPERVISOR">{getRoleLabel("SUPERVISOR")}</MenuItem>
              <MenuItem value="STAFF">موظف خدمات</MenuItem>
            </TextField>
          </Box>
        )}
      </Paper>

      <DailyLogTable
        mode={config.mode}
        loading={recordsLoading}
        records={visibleRecords}
        timezone={timezone}
        totalPages={totalPages}
        page={page}
        onPageChange={setPage}
        showPagination={showPagination}
        canEditRecords={canEditRecords}
        canDeleteRecords={canDeleteRecords}
        currentUserId={currentUserId}
        onEdit={openEditDialog}
        onDelete={openDeleteDialog}
      />
    </Stack>
  );

  return (
    <Container>
      <Box dir="rtl" sx={{ width: "100%", pb: 4 }}>
        <Paper
          elevation={0}
          sx={{
            ...pageCardSx,
            p: { xs: 1.4, md: 1.8 },
            mb: 1.5,
            background:
              "linear-gradient(135deg, rgba(255,252,247,.98), rgba(251,240,216,.45))",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.2}
          >
            <Box>
              <Back title={config.labels.pageTitle} />
              <Typography sx={{ mt: 0.5, color: "#708198", fontSize: 10 }}>
                {config.labels.pageSubtitle}
              </Typography>
            </Box>

            <Chip
              icon={<SettingsRounded />}
              label={`الإدارة: ${adminName}`}
              sx={{
                color: "#B78430",
                backgroundColor: "#FBF0D8",
                "& .MuiChip-icon": { color: "inherit" },
                fontWeight: 800,
              }}
            />
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ ...pageCardSx, mb: 1.5, overflow: "hidden" }}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {canConfigureAttendance && (
              <Tab value={0} icon={<SettingsRounded />} iconPosition="start" label="إعدادات الحضور" />
            )}
            <Tab value={1} icon={<GpsFixedRounded />} iconPosition="start" label="سجل الحضور اليومي" />
            <Tab value={2} icon={<AssessmentRounded />} iconPosition="start" label="تقرير الحضور" />
          </Tabs>
        </Paper>

        {tab === 0 ? (
          <AttendanceSettingsTab
            loading={settingsLoading}
            saving={settingsSaving}
            enabled={checkInEnabled}
            onToggleEnabled={setCheckInEnabled}
            schoolLocationConfigured={schoolLocationConfigured}
            onOpenSchoolSettings={() => navigate("/school/settings")}
            onSave={saveSettings}
            labels={config.labels.settings}
          />
        ) : tab === 1 ? (
          renderLog()
        ) : isTeacher ? (
          <TeacherSummarySection
            teachers={directory}
            termReady={termReady}
            summaryLoading={summaryLoading}
            summaryLoaded={summaryLoaded}
            summaryRows={summaryRows}
            summaryTotalTeachers={summaryTotalCount}
            summaryWorkingDays={summaryWorkingDays}
            summaryRange={summaryRange}
            setSummaryRange={setSummaryRange}
            overview={overview}
            tableTeacher={tableTeacher}
            setTableTeacher={setTableTeacher}
            onLoadSummary={loadSummary}
            onSelectDayFromChart={(date) => {
              setDailyDate(date);
              setPage(1);
              setTab(1);
            }}
            onOpenAbsenceDays={setAbsenceDays}
          />
        ) : (
          <StaffSummarySection
            staffMembers={directory}
            summaryLoading={summaryLoading}
            summaryLoaded={summaryLoaded}
            summaryRows={summaryRows}
            summaryTotalStaff={summaryTotalCount}
            summaryWorkingDays={summaryWorkingDays}
            summaryRange={summaryRange}
            setSummaryRange={setSummaryRange}
            onLoadSummary={loadSummary}
            onOpenAbsenceDays={setAbsenceDays}
          />
        )}
      </Box>

      <ManualAttendanceDialog
        open={manualOpen}
        saving={manualSaving}
        onClose={() => setManualOpen(false)}
        onSubmit={createManualRecord}
        form={manualForm}
        setForm={setManualForm}
        today={today}
        directory={directory}
        personFieldKey={config.personFieldKey}
        getPersonId={config.getPersonId}
        getPersonName={config.getPersonName}
        personLabel={config.labels.personLabel}
        personPlaceholder={config.labels.personPlaceholder}
        allowManualCheckOut={config.allowManualCheckOut}
        excludedPersonId={config.preventSelfActions ? currentUserId : ""}
      />

      <EditAttendanceDialog
        open={editOpen}
        saving={editSaving}
        onClose={() => setEditOpen(false)}
        onSubmit={saveEdit}
        form={editForm}
        setForm={setEditForm}
      />

      <DeleteAttendanceDialog
        open={deleteOpen}
        saving={deleteSaving}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        targetName={config.getDeleteTargetName(selectedRecord)}
      />

      <AbsenceDaysDialog
        absenceDays={absenceDays}
        onClose={() => setAbsenceDays(null)}
      />
    </Container>
  );
}
