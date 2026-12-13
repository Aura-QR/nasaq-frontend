import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AssessmentRounded,
  FileDownloadOutlined,
  RefreshRounded,
} from "@mui/icons-material";
import { toast } from "react-toastify";
import { downloadXlsx, minutesToHours } from "@/utils/exportXlsx";
import { toArabicDigits } from "@/utils/arabicDigits";
import {
  WEEKDAYS_AR,
  absenceBand,
  attendanceBand,
  band,
  computeTeacherSummaryTotals,
  formatMinutes,
  getTeacherName,
  hasEarlyLeaveBreakdown,
  hasEarlyLeaveMinutesBreakdown,
  normalizeId,
  pageCardSx,
  pct,
  sortTeacherSummaryRows,
} from "../attendanceAdmin.logic";
import { Rate, Tiles } from "./AttendanceWidgets";

export default function TeacherSummarySection({
  teachers,
  termReady,
  summaryLoading,
  summaryLoaded,
  summaryRows,
  summaryTotalTeachers,
  summaryWorkingDays,
  summaryRange,
  setSummaryRange,
  overview,
  tableTeacher,
  setTableTeacher,
  onLoadSummary,
  onSelectDayFromChart,
  onOpenAbsenceDays,
}) {
  /*
   * A monthly review is a search for outliers, and the server answers in
   * alphabetical order — which buries them. Sorting is the difference between
   * reading the report and scanning it.
   */
  const [summarySort, setSummarySort] = useState({
    key: "teacherName",
    direction: "asc",
  });
  const [exporting, setExporting] = useState(false);

  const summaryTotals = useMemo(
    () => computeTeacherSummaryTotals(summaryRows),
    [summaryRows]
  );

  const sortedSummaryRows = useMemo(
    () => sortTeacherSummaryRows(summaryRows, summarySort, tableTeacher),
    [summaryRows, summarySort, tableTeacher]
  );

  const toggleSummarySort = useCallback((key) => {
    setSummarySort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        // A name reads best from alif down; every other column is a count
        // somebody is looking for the largest of, so start those at the top.
        : { key, direction: key === "teacherName" ? "asc" : "desc" }
    );
  }, []);

  /*
   * The report as an Excel workbook: its own columns, right to left, times as
   * hours:minutes. A CSV opened in Arabic Excel put every value in one column
   * and showed minutes as raw numbers (8410) nobody could read.
   */
  const exportSummary = useCallback(async () => {
    const hasEarlyLeaveFields = sortedSummaryRows.some(hasEarlyLeaveBreakdown);
    const hasEarlyLeaveMinutesFields = sortedSummaryRows.some(
      hasEarlyLeaveMinutesBreakdown
    );
    const rows = sortedSummaryRows.map((row) => ({
      teacher: row?.teacherName || "معلم",
      status: row?.teacherDeleted ? "محذوف" : "حالي",
      workingDays: row.workingDays ?? summaryWorkingDays,
      attendanceRate: row.attendanceRate ?? "—",
      absenceRate: row.absenceRate ?? "—",
      punctualityRate: row.punctualityRate ?? "—",
      overLimit: row.overLimit == null ? "—" : row.overLimit ? "نعم" : "لا",
      present: Number(row?.daysPresent) || 0,
      absent: Number(row?.daysAbsent) || 0,
      excused: Number(row?.daysAbsentExcused) || 0,
      unexcused: Number(row?.daysAbsentUnexcused) || 0,
      lateDays: Number(row?.daysLate) || 0,
      lateTime: minutesToHours(row?.totalLateMinutes),
      earlyDays: Number(row?.daysLeftEarly) || 0,
      earlyDaysApproved: toArabicDigits(
        Number(row?.daysLeftEarlyApproved) || 0
      ),
      earlyDaysUnapproved: toArabicDigits(
        Number(row?.daysLeftEarlyUnapproved) || 0
      ),
      earlyTime: minutesToHours(row?.totalEarlyLeaveMinutes),
      earlyMinutesApproved: toArabicDigits(
        Number(row?.earlyLeaveMinutesApproved) || 0
      ),
      earlyMinutesUnapproved: toArabicDigits(
        Number(row?.earlyLeaveMinutesUnapproved) || 0
      ),
      workTime: minutesToHours(row?.totalWorkMinutes),
      expectedTime: minutesToHours(row?.totalExpectedWorkMinutes),
      noCheckout: Number(row?.daysMissingCheckOut) || 0,
      onDayOff: Number(row?.daysOnDayOff) || 0,
    }));
    const all = [
      { header: "المعلم", key: "teacher", width: 30 },
      { header: "الحالة", key: "status", width: 9 },
      { header: "أيام الدوام في الفترة", key: "workingDays" },
      { header: "أيام الحضور", key: "present" },
      { header: "نسبة الحضور %", key: "attendanceRate" },
      { header: "نسبة الغياب %", key: "absenceRate" },
      { header: "نسبة الانضباط %", key: "punctualityRate" },
      { header: "بلغ حد الغياب", key: "overLimit" },
      { header: "أيام الغياب", key: "absent" },
      { header: "غياب بعذر", key: "excused" },
      { header: "غياب بدون عذر", key: "unexcused" },
      { header: "أيام التأخير", key: "lateDays" },
      { header: "مجموع التأخير (ساعة:دقيقة)", key: "lateTime", width: 16 },
      { header: "أيام الخروج المبكر", key: "earlyDays" },
      ...(hasEarlyLeaveFields
        ? [
            { header: "خروج مبكر بإذن", key: "earlyDaysApproved" },
            { header: "خروج مبكر بدون إذن", key: "earlyDaysUnapproved" },
          ]
        : []),
      { header: "مجموع الخروج المبكر (ساعة:دقيقة)", key: "earlyTime", width: 18 },
      ...(hasEarlyLeaveMinutesFields
        ? [
            { header: "دقائق الخروج المبكر بإذن", key: "earlyMinutesApproved" },
            {
              header: "دقائق الخروج المبكر بدون إذن",
              key: "earlyMinutesUnapproved",
            },
          ]
        : []),
      { header: "ساعات العمل الفعلية", key: "workTime", width: 14 },
      { header: "ساعات العمل المطلوبة", key: "expectedTime", width: 14 },
      { header: "أيام بدون تسجيل انصراف", key: "noCheckout" },
      { header: "دوام في يوم إجازة", key: "onDayOff" },
    ];
    // Columns that are zero for every teacher add nothing but width.
    const optional = new Set([
      "excused",
      "unexcused",
      "lateDays",
      "earlyDays",
      "noCheckout",
      "onDayOff",
    ]);
    const columns = all.filter((c) => !optional.has(c.key) || rows.some((r) => r[c.key]));
    setExporting(true);
    try {
      await downloadXlsx({
        fileName: `تقرير-حضور-المعلمين-${summaryRange.dateFrom || "بداية"}-${summaryRange.dateTo || "نهاية"}`,
        sheetName: "حضور المعلمين",
        title: `تقرير حضور المعلمين من ${summaryRange.dateFrom || "—"} إلى ${summaryRange.dateTo || "—"}`,
        columns,
        rows,
      });
    } catch {
      toast.error("تعذر تصدير التقرير");
    } finally {
      setExporting(false);
    }
  }, [sortedSummaryRows, summaryWorkingDays, summaryRange.dateFrom, summaryRange.dateTo]);

  return (
    <Stack spacing={1.5}>
      <Paper elevation={0} sx={{ ...pageCardSx, p: { xs: 1.5, md: 2 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="space-between"
          gap={1.2}
        >
          <Box>
            <Typography sx={{ color: "#122F4D", fontSize: 16, fontWeight: 900 }}>
              تقرير حضور المعلمين
            </Typography>
            <Typography sx={{ mt: 0.25, color: "#708198", fontSize: 10 }}>
              ملخص الحضور والتأخير والخروج المبكر وساعات العمل خلال فترة محددة.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            onClick={onLoadSummary}
            disabled={summaryLoading || !termReady}
            startIcon={
              summaryLoading ? <CircularProgress size={15} /> : <RefreshRounded />
            }
            sx={{ borderRadius: "11px" }}
          >
            {summaryLoading ? "جارٍ تحميل التقرير" : "تحديث التقرير"}
          </Button>
        </Stack>

        <Box
          sx={{
            mt: 1.5,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
              lg: "1fr 1fr 1.25fr auto",
            },
            gap: 1,
            alignItems: "center",
          }}
        >
          <TextField
            type="date"
            label="من تاريخ"
            value={summaryRange.dateFrom}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                dateFrom: event.target.value,
              }))
            }
            InputLabelProps={{ shrink: true }}
            size="small"
            fullWidth
          />

          <TextField
            type="date"
            label="إلى تاريخ"
            value={summaryRange.dateTo}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                dateTo: event.target.value,
              }))
            }
            InputLabelProps={{ shrink: true }}
            size="small"
            fullWidth
          />

          <TextField
            select
            label="المعلم"
            value={summaryRange.teacherId}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                teacherId: event.target.value,
              }))
            }
            size="small"
            fullWidth
          >
            <MenuItem value="">كل المعلمين</MenuItem>
            {teachers.map((teacher, index) => (
              <MenuItem
                key={normalizeId(teacher) || index}
                value={normalizeId(teacher)}
              >
                {getTeacherName(teacher)}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            onClick={onLoadSummary}
            disabled={summaryLoading || !termReady}
            startIcon={
              summaryLoading ? (
                <CircularProgress size={15} color="inherit" />
              ) : (
                <AssessmentRounded />
              )
            }
            sx={{
              minHeight: 40,
              px: 2.2,
              color: "#122F4D",
              backgroundColor: "#F2D792",
              boxShadow: "none",
              borderRadius: "11px",
              fontWeight: 900,
              "&:hover": {
                backgroundColor: "#E8C96F",
                boxShadow: "none",
              },
            }}
          >
            عرض التقرير
          </Button>
        </Box>

        {summaryLoaded && summaryRows.length > 0 ? (
          <Box sx={{ mt: 1.2, display: "flex", justifyContent: "flex-start" }}>
            <Button
              variant="outlined"
              onClick={exportSummary}
              disabled={exporting}
              startIcon={
                exporting ? <CircularProgress size={16} /> : <FileDownloadOutlined />
              }
              sx={{ minHeight: 40, px: 2.2, borderRadius: "11px", fontWeight: 800 }}
            >
              {`تصدير إلى Excel (${sortedSummaryRows.length} معلم)`}
            </Button>
          </Box>
        ) : null}
      </Paper>

      <Tiles
        items={[
          ["متوسط نسبة الحضور", pct(overview?.attendanceRate), null, attendanceBand(overview?.attendanceRate)],
          ["متوسط نسبة الغياب", pct(overview?.absenceRate), null, absenceBand(overview?.absenceRate)],
          ["نسبة الانضباط بالموعد", pct(overview?.punctualityRate), null, band(overview?.punctualityRate)],
          [
            "الغياب بغير عذر",
            overview?.totalAbsentUnexcused,
            overview?.totalAbsentDays != null
              ? `من أصل ${overview.totalAbsentDays} يوم غياب`
              : null,
          ],
          [
            "بلوغ حد الغياب",
            overview?.overLimitCount,
            overview?.teacherAbsenceAlertDays === null
              ? "لم يُحدَّد حد غياب المعلمين في الإعدادات"
              : null,
          ],
        ]}
      />

      <Typography variant="body2">
        حضور كامل: {overview?.perfectAttendanceCount ?? "—"} · أيام الحضور:{" "}
        {summaryTotals.daysPresent} · أيام التأخير: {summaryTotals.daysLate}
        {((overview?.totalLeftEarlyApproved != null &&
          overview?.totalLeftEarlyUnapproved != null) ||
          summaryRows.some(hasEarlyLeaveBreakdown)) &&
          (() => {
            const useOverview =
              overview?.totalLeftEarlyApproved != null &&
              overview?.totalLeftEarlyUnapproved != null;
            const approved = useOverview
              ? Number(overview.totalLeftEarlyApproved) || 0
              : summaryTotals.daysLeftEarlyApproved;
            const unapproved = useOverview
              ? Number(overview.totalLeftEarlyUnapproved) || 0
              : summaryTotals.daysLeftEarlyUnapproved;
            const total = useOverview
              ? approved + unapproved
              : summaryTotals.daysLeftEarly;
            return (
              <>
                {" · "}
                {toArabicDigits(
                  total > 0
                    ? `الخروج المبكر: ${total} (بإذن ${approved} · بدون إذن ${unapproved})`
                    : `الخروج المبكر: ${total}`
                )}
              </>
            );
          })()}
        {" · "}المعلمون: {summaryTotalTeachers}
      </Typography>

      {!!overview?.overLimit?.length && (
        <Alert severity="warning">
          بلغ حد الغياب:{" "}
          {overview.overLimit.map((t) => (
            <Button
              key={t.teacherId}
              size="small"
              onClick={() => setTableTeacher(normalizeId(t.teacherId))}
            >
              {t.teacherName} ({t.daysAbsentUnexcused} أيام بغير عذر)
            </Button>
          ))}
        </Alert>
      )}
      {tableTeacher && (
        <Button onClick={() => setTableTeacher("")}>إلغاء تصفية المعلم</Button>
      )}

      {!!overview?.daily?.length && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography fontWeight={800}>نسبة الحضور حسب اليوم (%)</Typography>
          <Stack direction="row" gap={2} flexWrap="wrap" sx={{ mt: 0.5 }}>
            <Typography variant="caption" sx={{ color: attendanceBand(95) }}>
              حضور 95% فأكثر
            </Typography>
            <Typography variant="caption" sx={{ color: attendanceBand(0) }}>
              حضور أقل من 95%
            </Typography>
          </Stack>
          <Box sx={{ overflowX: "auto" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "end",
                gap: 1,
                minWidth: Math.max(300, overview.daily.length * 42),
              }}
            >
              {overview.daily.map((d) => (
                <Tooltip
                  key={d.date}
                  title={`${d.date} · الحضور ${d.present}/${d.expected} · التأخير ${d.late} · الغياب ${d.absent ?? "—"} · بعذر ${d.absentExcused ?? "—"} · الانضباط ${pct(d.punctualityRate)} · الحضور ${pct(d.attendanceRate)} · نسبة الغياب ${pct(d.absenceRate)}`}
                >
                  <Box
                    component="button"
                    aria-label={`${d.date} ${pct(d.attendanceRate)}`}
                    onClick={() => onSelectDayFromChart(d.date)}
                    sx={{
                      cursor: "pointer",
                      border: 0,
                      bgcolor: "transparent",
                      flex: 1,
                      minWidth: 34,
                      p: 0,
                    }}
                  >
                    <Box sx={{ height: 125, display: "flex", alignItems: "end" }}>
                      <Box
                        sx={{
                          width: "100%",
                          height: `${d.attendanceRate ?? 0}%`,
                          minHeight: 2,
                          bgcolor: attendanceBand(d.attendanceRate),
                          borderRadius: "4px 4px 0 0",
                        }}
                      />
                    </Box>
                    <Typography variant="caption">{d.date.slice(5)}</Typography>
                  </Box>
                </Tooltip>
              ))}
            </Box>
          </Box>
        </Paper>
      )}

      {!!overview?.byWeekday?.length && (
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {overview.byWeekday.map((d) => (
            <Chip
              key={d.weekday}
              label={
                <Box component="span">
                  {WEEKDAYS_AR[d.weekday] || d.weekday} ·{" "}
                  <Box component="span" sx={{ color: attendanceBand(d.attendanceRate) }}>
                    حضور {pct(d.attendanceRate)}
                  </Box>{" "}
                  ·{" "}
                  <Box component="span" sx={{ color: absenceBand(d.absenceRate) }}>
                    غياب {pct(d.absenceRate)}
                  </Box>
                </Box>
              }
              sx={{
                bgcolor:
                  d.attendanceRate != null &&
                  d.attendanceRate ===
                    Math.min(
                      ...overview.byWeekday
                        .filter((x) => x.attendanceRate != null)
                        .map((x) => x.attendanceRate)
                    )
                    ? "#fbeeee"
                    : undefined,
                color: "text.secondary",
              }}
            />
          ))}
        </Stack>
      )}

      <Alert severity="info" sx={{ borderRadius: "14px" }}>
        {"\"غير مقاس\""} لا يعني أن المعلم حضر أو انصرف في الموعد؛ بل يعني أن جدول
        المدرسة لم يكن يحتوي على وقت بداية أو نهاية يمكن القياس عليه في ذلك اليوم.
      </Alert>

      <Paper elevation={0} sx={{ ...pageCardSx, overflow: "hidden" }}>
        {summaryLoading ? (
          <Box sx={{ minHeight: 320, display: "grid", placeItems: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 1770 }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: "rgba(36,74,112,.035)" }}>
                  {[
                    ["teacherName", "المعلم", "right"],
                    [null, "الحالة", "center"],
                    ["workingDays", "أيام الدوام", "center"],
                    ["daysPresent", "أيام الحضور", "center"],
                    ["attendanceRate", "نسبة الحضور", "center"],
                    ["absenceRate", "نسبة الغياب", "center"],
                    ["punctualityRate", "نسبة الانضباط", "center"],
                    ["daysAbsent", "أيام الغياب", "center"],
                    ["daysAbsentExcused", "بعذر", "center"],
                    ["daysAbsentUnexcused", "بدون عذر", "center"],
                    ["daysLate", "أيام التأخير", "center"],
                    ["totalLateMinutes", "إجمالي التأخير", "center"],
                    ["daysLeftEarly", "الخروج المبكر", "center"],
                    ["totalEarlyLeaveMinutes", "إجمالي الخروج المبكر", "center"],
                    [null, "العمل / المتوقع", "right"],
                    ["daysMissingCheckOut", "بدون انصراف", "center"],
                    [null, "تأخير غير مقاس", "center"],
                    [null, "خروج غير مقاس", "center"],
                    [null, "دوام في إجازة", "center"],
                  ].map(([key, title, align]) => (
                    <TableCell key={title} align={align}>
                      {key ? (
                        <TableSortLabel
                          active={summarySort.key === key}
                          direction={
                            summarySort.key === key ? summarySort.direction : "desc"
                          }
                          onClick={() => toggleSummarySort(key)}
                        >
                          {title}
                        </TableSortLabel>
                      ) : (
                        title
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {!summaryLoaded ? (
                  <TableRow>
                    <TableCell colSpan={19} align="center" sx={{ py: 7, color: "#708198" }}>
                      اختر الفترة ثم اضغط «عرض التقرير».
                    </TableCell>
                  </TableRow>
                ) : !sortedSummaryRows.length ? (
                  <TableRow>
                    <TableCell colSpan={19} align="center" sx={{ py: 7, color: "#708198" }}>
                      لا توجد بيانات حضور في الفترة المحددة.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedSummaryRows.map((row, index) => (
                    <TableRow
                      key={normalizeId(row?.teacherId) || `${row?.teacherName || "teacher"}-${index}`}
                      sx={{ bgcolor: row.overLimit === true ? "#fbeeee" : undefined }}
                      hover
                    >
                      <TableCell align="right">
                        <Typography sx={{ color: "#122F4D", fontSize: 11, fontWeight: 900 }}>
                          {row?.teacherName || "معلم"}
                        </Typography>
                        {row.overLimit === true && (
                          <Chip size="small" label="بلغ حد الغياب" color="error" />
                        )}
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={row?.teacherDeleted ? "محذوف" : "حالي"}
                          sx={{
                            color: row?.teacherDeleted ? "#A44343" : "#237449",
                            backgroundColor: row?.teacherDeleted
                              ? "rgba(201,79,79,.12)"
                              : "rgba(116,201,154,.17)",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      <TableCell align="center">{row.workingDays ?? "—"}</TableCell>
                      <TableCell align="center">{Number(row?.daysPresent) || 0}</TableCell>
                      <TableCell align="center">
                        <Rate value={row.attendanceRate} bar colorFor={attendanceBand} />
                      </TableCell>
                      <TableCell align="center">
                        <Rate value={row.absenceRate} bar colorFor={absenceBand} />
                      </TableCell>
                      <TableCell align="center">
                        <Rate value={row.punctualityRate} />
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={Number(row?.daysAbsent) || 0}
                          {...(Number(row?.daysAbsent) > 0 && Array.isArray(row?.absentDates)
                            ? {
                                clickable: true,
                                title: "عرض أيام الغياب",
                                onClick: () =>
                                  onOpenAbsenceDays({
                                    name: row?.teacherName || "",
                                    dates: row.absentDates,
                                  }),
                              }
                            : {})}
                          sx={{
                            color: Number(row?.daysAbsent) > 0 ? "#A44343" : "#237449",
                            backgroundColor:
                              Number(row?.daysAbsent) > 0
                                ? "rgba(201,79,79,.12)"
                                : "rgba(116,201,154,.12)",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      <TableCell align="center">
                        {Number(row?.daysAbsentExcused) || 0}
                      </TableCell>
                      <TableCell align="center">
                        {Number(row?.daysAbsentUnexcused) || 0}
                      </TableCell>

                      <TableCell align="center">
                        {Number(row?.daysLate) || 0}
                      </TableCell>
                      <TableCell align="center">
                        {formatMinutes(Number(row?.totalLateMinutes) || 0)}
                      </TableCell>
                      <TableCell align="center">
                        <Box>{Number(row?.daysLeftEarly) || 0}</Box>
                        {Number(row?.daysLeftEarly) > 0 &&
                          hasEarlyLeaveBreakdown(row) && (
                            <Typography
                              variant="caption"
                              component="div"
                              color="text.secondary"
                              sx={{ whiteSpace: "nowrap", mt: 0.25 }}
                            >
                              {toArabicDigits(
                                `بإذن ${Number(row.daysLeftEarlyApproved) || 0} · بدون إذن ${Number(row.daysLeftEarlyUnapproved) || 0}`
                              )}
                            </Typography>
                          )}
                      </TableCell>
                      <TableCell align="center">
                        <Box>
                          {formatMinutes(Number(row?.totalEarlyLeaveMinutes) || 0)}
                        </Box>
                        {Number(row?.daysLeftEarly) > 0 &&
                          hasEarlyLeaveMinutesBreakdown(row) && (
                            <Typography
                              variant="caption"
                              component="div"
                              color="text.secondary"
                              sx={{ whiteSpace: "nowrap", mt: 0.25 }}
                            >
                              {toArabicDigits(
                                `بإذن ${formatMinutes(Number(row.earlyLeaveMinutesApproved) || 0)} · بدون إذن ${formatMinutes(Number(row.earlyLeaveMinutesUnapproved) || 0)}`
                              )}
                            </Typography>
                          )}
                      </TableCell>

                      <TableCell align="right">
                        <Typography sx={{ fontSize: 9.5, fontWeight: 800, whiteSpace: "nowrap" }}>
                          {formatMinutes(row?.totalWorkMinutes, { duration: true })}
                          {" من "}
                          {formatMinutes(row?.totalExpectedWorkMinutes, { duration: true })}
                          {" متوقعة"}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={Number(row?.daysMissingCheckOut) || 0}
                          sx={{
                            color: Number(row?.daysMissingCheckOut) > 0 ? "#A44343" : "#237449",
                            backgroundColor:
                              Number(row?.daysMissingCheckOut) > 0
                                ? "rgba(201,79,79,.12)"
                                : "rgba(116,201,154,.12)",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      <TableCell align="center">
                        {Number(row?.daysLatenessNotTracked) || 0}
                      </TableCell>
                      <TableCell align="center">
                        {Number(row?.daysEarlyLeaveNotTracked) || 0}
                      </TableCell>
                      <TableCell align="center">
                        {Number(row?.daysOnDayOff) || 0}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
