import { useEffect, useState } from "react";
import { useAuthUser } from "react-auth-kit";
import {
  Alert, Box, Button, Checkbox, Chip, FormControlLabel, MenuItem,
  Paper, Skeleton, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableFooter,
  TableHead, TableRow, TableSortLabel, Tabs, TextField, ToggleButton,
  ToggleButtonGroup, Tooltip, Typography,
} from "@mui/material";
import {
  AssessmentOutlined, CalendarMonthOutlined, DownloadOutlined, FactCheckOutlined,
  PlayLessonOutlined, PrintOutlined, RefreshRounded, ShowChartRounded,
} from "@mui/icons-material";
import Container from "@/components/Container/Container";
import { fetchAcademicYears } from "@/APIs/school/academicYears";
import { fetchStages } from "@/APIs/school/stages";
import { fetchTerms } from "@/APIs/school/terms";
import { toArabicDigits } from "@/utils/arabicDigits";
import { downloadXlsx } from "@/utils/exportXlsx";
import { getSchoolSessionInfo } from "@/utils/school/schoolSession";
import {
  breakdowns, displayCell, fetchPlatformReport, formatDate, formatRate, formatValue,
  metricViews, monthRange, preparationTable, remoteTable, statuses,
} from "./reportData";
import { countedNote, remoteEmptyHeading } from "./countedNote";
import "./platformStats.css";

const title = "إحصائيات المنصة";
const tabs = { remote: "الحصص والحضور والتفاعل", preparation: "تحضير المعلمات" };
const allDays = "جميع أيام الدراسة";
const periods = {
  current: "الفصل الدراسي الحالي",
  term: "فصل دراسي",
  month: "شهر",
  custom: "فترة مخصصة",
};
const getId = (item) => item._id ?? item.id;
const localTodayIso = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};
const optionsFrom = (result, key) => {
  if (result.status === false) throw new Error(result.message);
  const data = result.data;
  return Array.isArray(data) ? data : data?.[key] ?? data?.items ?? data?.docs ?? data?.results ?? [];
};

function Select({ label, value, onChange, children, disabled = false }) {
  return (
    <TextField select size="small" label={label} value={value} disabled={disabled}
      onChange={(event) => onChange(event.target.value)} sx={{ minWidth: 180 }}>
      {children}
    </TextField>
  );
}

function ReportStatus({ heading, description, action, onAction }) {
  return (
    <Paper variant="outlined" className="platform-stats-status" role="status">
      <Box className="platform-stats-status-icon"><AssessmentOutlined /></Box>
      <Box className="platform-stats-status-copy">
        <Typography component="h2" variant="subtitle1" fontWeight={800}>{heading}</Typography>
        {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
      </Box>
      {action && (
        <Button className="platform-stats-controls" variant="outlined" onClick={onAction}>{action}</Button>
      )}
    </Paper>
  );
}

function RemoteSummary({ summary }) {
  const value = (key) => formatValue(summary[key]);
  const cards = [
    {
      key: "lessons", label: "الحصص", icon: <PlayLessonOutlined />,
      headline: ["إجمالي الحصص", value("lessons")],
      details: [
        ["أيام الدراسة", value("days")],
        ["حصص عن بُعد", value("remoteLessons")],
        ...(summary.lessonsWithLink == null ? [] : [["حصص بها رابط", value("lessonsWithLink")]]),
      ],
    },
    {
      key: "attendance", label: "الحضور", icon: <FactCheckOutlined />,
      headline: ["حضور الطالبات", formatRate(summary.studentAttendanceRate)],
      details: [
        ["حضور المعلمات", formatRate(summary.teacherAttendanceRate)],
        ["أيام حضور المعلمات", value("teacherDaysCheckedIn") + " من " + value("teacherDaysExpected")],
        ...(summary.teacherDaysAbsentExcused == null ? [] : [["غياب بعذر", value("teacherDaysAbsentExcused")]]),
        ...(summary.teacherDaysAbsentUnexcused == null ? [] : [["غياب بدون عذر", value("teacherDaysAbsentUnexcused")]]),
        ["تسجيل الحضور عن بُعد", value("remoteCheckIns")],
      ],
    },
    {
      key: "engagement", label: "التفاعل", icon: <ShowChartRounded />,
      headline: ["نسبة المشاركة", formatRate(summary.participationRate)],
      details: [
        ["الواجبات المسلّمة", value("homeworkSubmissions")],
        ["الطالبات المسلّمات للواجبات", value("homeworkSubmitters")],
        ["محاولات الاختبارات", value("examAttempts")],
      ],
    },
  ];
  return (
    <>
      <Box className="platform-stats-cards">
        {cards.map(({ key, label, icon, headline, details }) => (
          <Paper key={key} component="section" variant="outlined" className="platform-stats-metric" data-metric={key}>
            <Stack direction="row" alignItems="center" gap={1}>
              <Box className="platform-stats-metric-icon">{icon}</Box>
              <Typography component="h2" variant="subtitle1" fontWeight={800}>{label}</Typography>
            </Stack>
            <Typography component="p" className="platform-stats-metric-value">{headline[1]}</Typography>
            <Typography variant="body2" color="text.secondary">{headline[0]}</Typography>
            <Box component="dl" className="platform-stats-metric-details">
              {details.map(([detail, amount]) => (
                <div key={detail}><dt>{detail}</dt><dd>{amount}</dd></div>
              ))}
            </Box>
          </Paper>
        ))}
      </Box>
      {summary.lessonsWithLink != null && (
        <Typography variant="body2" color="text.secondary">
          روابط الحصص محسوبة وفق الروابط الحالية للمعلمات
        </Typography>
      )}
    </>
  );
}

function ReportTable({ table, sort, changeSort, includeExams }) {
  const { rows, columns, totals } = table;
  const renderCells = (row, tooltips) => columns.map(({ key }, index) => {
    const value = displayCell(key, row[key]);
    return (
      <TableCell key={key} align={index === 0 || key === "specialization" ? "right" : "center"}
        component={index === 0 ? "th" : "td"} scope={index === 0 ? "row" : undefined}>
        {tooltips && key === "quizzes" && includeExams ? (
          <Tooltip title={"من التحضير " + formatValue(row.preparationQuizzes) +
            " · من صفحة الاختبارات " + formatValue(row.examQuizzes)}>
            <span tabIndex={0}>{value}</span>
          </Tooltip>
        ) : value}
      </TableCell>
    );
  });
  return (
    <TableContainer component={Paper} variant="outlined" className="platform-stats-table"
      role="region" aria-label="جدول الإحصائيات" tabIndex={0}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map(({ key, header }, index) => (
              <TableCell key={key} align={index === 0 || key === "specialization" ? "right" : "center"}
                sortDirection={sort?.key === key ? sort.direction : false}>
                {changeSort ? (
                  <TableSortLabel active={sort.key === key} direction={sort.key === key ? sort.direction : "asc"}
                    onClick={() => changeSort(key)}>{header}</TableSortLabel>
                ) : header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={index} hover>{renderCells(row, true)}</TableRow>
          ))}
          {!rows.length && (
            <TableRow><TableCell colSpan={columns.length} align="center">لا توجد بيانات للعرض</TableCell></TableRow>
          )}
        </TableBody>
        {totals && <TableFooter><TableRow>{renderCells(totals, false)}</TableRow></TableFooter>}
      </Table>
    </TableContainer>
  );
}

export default function PlatformStats({ canReadRemote, canReadPreparation }) {
  const authUser = useAuthUser();
  const { schoolName } = getSchoolSessionInfo(authUser());
  const [selectedTab, setTab] = useState(null);
  const allowedTabs = Object.entries(tabs).filter(([key]) =>
    key === "remote" ? canReadRemote : canReadPreparation);
  const tab = allowedTabs.some(([key]) => key === selectedTab) ? selectedTab : allowedTabs[0]?.[0];
  const [mode, setMode] = useState("current");
  const [termId, setTermId] = useState("");
  const [month, setMonth] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [scope, setScope] = useState("remote");
  const [stageId, setStageId] = useState("");
  const [breakdown, setBreakdown] = useState("byDay");
  const [metricView, setMetricView] = useState("overview");
  const [selected, setSelected] = useState(["approved", "pending"]);
  const [includeExams, setIncludeExams] = useState(true);
  const [teacherId, setTeacherId] = useState("");
  const [sort, setSort] = useState({ key: "teacherName", direction: "asc" });
  const [stages, setStages] = useState([]);
  const [terms, setTerms] = useState([]);
  const [termsLoading, setTermsLoading] = useState(false);
  const [stagesError, setStagesError] = useState("");
  const [termsError, setTermsError] = useState("");
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    if (!canReadRemote) return;
    let active = true;
    fetchStages().then((response) => {
      if (active) setStages(optionsFrom(response, "stages"));
    }).catch(() => {
      if (active) setStagesError("تعذر تحميل المراحل الدراسية");
    });
    return () => { active = false; };
  }, [canReadRemote]);

  useEffect(() => {
    if (mode !== "term" || terms.length) return;
    let active = true;
    setTermsLoading(true);
    setTermsError("");
    async function loadTerms() {
      const years = optionsFrom(await fetchAcademicYears(), "academicYears");
      const lists = await Promise.all(years.map(async (year) => {
        const response = await fetchTerms(getId(year));
        return optionsFrom(response, "terms").map((term) => ({ ...term, yearName: year.name }));
      }));
      if (active) setTerms(lists.flat());
    }
    loadTerms().catch(() => {
      if (active) setTermsError("تعذر تحميل الفصول الدراسية");
    }).finally(() => {
      if (active) setTermsLoading(false);
    });
    return () => { active = false; };
  }, [mode, terms.length]);

  const invalidDates = mode === "custom" && from && to && from > to;
  let periodParams = null;
  if (mode === "current") periodParams = {};
  if (mode === "term" && termId) periodParams = { termId };
  if (mode === "month" && month) periodParams = monthRange(month);
  if (mode === "custom" && from && to && !invalidDates) periodParams = { from, to };
  const paramsKey = tab && periodParams && JSON.stringify(tab === "remote"
    ? { ...periodParams, scope, ...(stageId ? { stageId } : {}) }
    : periodParams);
  const requestKey = JSON.stringify([tab, paramsKey, retry]);

  useEffect(() => {
    if (!paramsKey) return;
    const controller = new AbortController();
    fetchPlatformReport(tab, JSON.parse(paramsKey), controller.signal).then((report) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, report });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, status: error.response?.status, error: true });
      }
    });
    return () => controller.abort();
  }, [paramsKey, requestKey, tab]);

  const activeResult = result?.key === requestKey ? result : null;
  const report = activeResult?.report;
  const range = report ? "من " + formatDate(report.period.from) + " إلى " + formatDate(report.period.to) : "";
  const isPreparation = tab === "preparation";
  const partialNote = !isPreparation && report ? countedNote(report.period, localTodayIso()) : null;
  const emptyRemote = tab === "remote" && scope === "remote" && report?.summary.days === 0;
  const countedNoteText = !partialNote || emptyRemote
    ? ""
    : partialNote.kind === "none"
      ? "لم ينتهِ أي يوم دراسي في هذه الفترة بعد"
      : formatDate(partialNote.date)
        ? "الفترة لم تنتهِ بعد، والأرقام تشمل الأيام المنتهية فقط · آخر يوم محسوب: " + formatDate(partialNote.date)
        : "";
  const teachers = report?.teachers ?? [];
  const selectedTeacher = teachers.find((teacher) => teacher.teacherId === teacherId);
  const teacherOptions = teachers.filter((teacher) => teacher.teacherId).sort((first, second) =>
    (first.name ?? "").localeCompare(second.name ?? "", "ar"));
  const table = isPreparation
    ? preparationTable(selectedTeacher ? [selectedTeacher] : teachers, selected, includeExams, sort)
    : remoteTable(report, breakdown, metricView);
  const selectedTerm = terms.find((term) => getId(term) === termId);
  const termLabel = report?.period.termName ?? (mode === "term" ? selectedTerm?.name : "");
  const reportTitle = toArabicDigits((isPreparation ? "إحصائية تحضير المعلمات" : tabs.remote) +
    " — " + (termLabel || range));
  const retryReport = () => setRetry((count) => count + 1);

  function toggleStatus(status) {
    setSelected((current) => current.includes(status)
      ? current.length > 1 ? current.filter((item) => item !== status) : current
      : [...current, status]);
  }

  async function exportReport() {
    setExporting(true);
    setExportError("");
    try {
      const rows = table.totals ? [...table.rows, table.totals] : table.rows;
      const filters = isPreparation
        ? [
          "حالة التحضير — " + Object.keys(statuses).filter((key) => selected.includes(key)).map((key) => statuses[key]).join("، "),
          includeExams ? "مع اختبارات صفحة الاختبارات" : "اختبارات التحضير فقط",
          selectedTeacher && "المعلمة — " + selectedTeacher.name,
        ].filter(Boolean).join(" · ")
        : [scope === "all" ? allDays : "أيام التعليم عن بُعد فقط",
          stages.find((stage) => getId(stage) === stageId)?.name ?? "جميع المراحل",
          breakdowns[breakdown].label, metricViews[metricView].label].join(" · ");
      const subtitle = [filters, countedNoteText].filter(Boolean).join(" · ");
      await downloadXlsx({
        fileName: title + " - " + tabs[tab],
        sheetName: tabs[tab],
        title: reportTitle,
        subtitle: toArabicDigits(subtitle),
        columns: table.columns,
        rows: rows.map((row) => Object.fromEntries(table.columns.map(({ key }) =>
          [key, key === "specialization" && row[key] == null ? "" : displayCell(key, row[key])]))),
      });
    } catch {
      setExportError("تعذر تصدير التقرير");
    } finally {
      setExporting(false);
    }
  }

  return (
    <Container>
      <Stack component="section" className="platform-stats" dir="rtl" spacing={2}>
        <Box className="platform-stats-header platform-stats-controls">
          <Stack direction="row" alignItems="center" gap={1.5}>
            <Box className="platform-stats-header-icon"><AssessmentOutlined /></Box>
            <Typography component="h1" variant="h5" fontWeight={800}>{title}</Typography>
          </Stack>
          <Stack direction="row" gap={1} flexWrap="wrap" className="platform-stats-actions">
            <Button variant="outlined" disabled={!report} onClick={() => window.print()}>
              <PrintOutlined fontSize="small" /> طباعة / PDF
            </Button>
            <Button variant="contained" disableElevation
              disabled={!report || emptyRemote || exporting} onClick={exportReport}>
              <DownloadOutlined fontSize="small" />
              {exporting ? "جارٍ التصدير…" : "تصدير Excel"}
            </Button>
          </Stack>
        </Box>
        <Paper variant="outlined" className="platform-stats-workspace platform-stats-controls">
          <Tabs value={tab} onChange={(_, value) => { setTab(value); setExportError(""); }}
            variant="fullWidth" aria-label={title}>
            {allowedTabs.map(([key, label]) => <Tab key={key} value={key} label={label} id={"stats-tab-" + key} aria-controls="stats-panel" />)}
          </Tabs>
          <Stack gap={1.75} className="platform-stats-filters">
            <Stack gap={1.5}>
              <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
                <Select label="الفترة" value={mode} onChange={setMode}>
                  {Object.entries(periods).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
                </Select>
                {mode === "term" && (
                  <Select label="الفصل الدراسي" value={termId} onChange={setTermId}>
                    <MenuItem value="">{termsLoading ? "جارٍ تحميل الفصول…" : "اختاري الفصل الدراسي"}</MenuItem>
                    {terms.map((term) => (
                      <MenuItem key={getId(term)} value={getId(term)}>
                        {toArabicDigits([term.name, term.yearName].filter(Boolean).join(" — "))}
                      </MenuItem>
                    ))}
                  </Select>
                )}
                {mode === "month" && (
                  <TextField size="small" type="month" label="الشهر" value={month}
                    slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setMonth(event.target.value)} />
                )}
                {mode === "custom" && (
                  <>
                    <TextField size="small" type="date" label="من" value={from}
                      slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setFrom(event.target.value)} />
                    <TextField size="small" type="date" label="إلى" value={to} error={Boolean(invalidDates)}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: from || undefined } }}
                      onChange={(event) => setTo(event.target.value)} />
                  </>
                )}
                {!isPreparation && (
                  <>
                    <Select label="الأيام" value={scope} onChange={setScope}>
                      <MenuItem value="remote">أيام التعليم عن بُعد فقط</MenuItem>
                      <MenuItem value="all">{allDays}</MenuItem>
                    </Select>
                    <Select label="المرحلة" value={stageId || "all"} onChange={(value) => setStageId(value === "all" ? "" : value)}>
                      <MenuItem value="all">جميع المراحل</MenuItem>
                      {stages.map((stage) => <MenuItem key={getId(stage)} value={getId(stage)}>{toArabicDigits(stage.name)}</MenuItem>)}
                    </Select>
                  </>
                )}
                {isPreparation && (
                  <Select label="المعلمة" value={selectedTeacher?.teacherId ?? "all"}
                    onChange={(value) => setTeacherId(value === "all" ? "" : value)} disabled={!teacherOptions.length}>
                    <MenuItem value="all">جميع المعلمات</MenuItem>
                    {teacherOptions.map((teacher) => (
                      <MenuItem key={teacher.teacherId} value={teacher.teacherId}>
                        {toArabicDigits([teacher.name, teacher.specialization].filter(Boolean).join(" — "))}
                        {teacher.left && " (منتهية خدمتها)"}
                      </MenuItem>
                    ))}
                  </Select>
                )}
              </Stack>
              {invalidDates && <Alert severity="warning">تاريخ نهاية الفترة يجب أن يكون في تاريخ البدء أو بعده</Alert>}
              {mode === "term" && termsError && <Alert severity="error">{termsError}</Alert>}
              {exportError && <Alert severity="error">{exportError}</Alert>}
            </Stack>
            {isPreparation && (
              <Stack className="platform-stats-preparation-filters">
                <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} role="group" aria-label="حالة التحضير">
                  <Typography variant="body2" fontWeight={700}>حالة التحضير</Typography>
                  {Object.entries(statuses).map(([status, label]) => (
                    <Chip key={status} label={label} clickable aria-pressed={selected.includes(status)}
                      disabled={selected.length === 1 && selected.includes(status)}
                      color={selected.includes(status) ? "primary" : "default"}
                      variant={selected.includes(status) ? "filled" : "outlined"} onClick={() => toggleStatus(status)} />
                  ))}
                </Stack>
                <FormControlLabel label="احتساب اختبارات صفحة الاختبارات"
                  control={<Checkbox size="small" checked={includeExams} onChange={(event) => setIncludeExams(event.target.checked)} />} />
              </Stack>
            )}
            {!isPreparation && stagesError && <Alert severity="error">{stagesError}</Alert>}
            {range && (
              <Stack spacing={0.25}>
                <Stack direction="row" alignItems="center" gap={0.75} color="text.secondary">
                  <CalendarMonthOutlined fontSize="small" />
                  <Typography variant="body2">{range}</Typography>
                </Stack>
                {countedNoteText && (
                  <Typography variant="caption" color="text.secondary">{countedNoteText}</Typography>
                )}
              </Stack>
            )}
          </Stack>
        </Paper>
        <Stack id="stats-panel" role="tabpanel" aria-labelledby={"stats-tab-" + tab} aria-busy={Boolean(paramsKey && !activeResult)}>
          {!paramsKey && (
            <ReportStatus heading="اختاري فترة التقرير"
              description="حددي الفصل الدراسي أو الشهر أو تاريخَي بداية الفترة ونهايتها لعرض الإحصائيات." />
          )}
          {paramsKey && !activeResult && (
            <Paper variant="outlined" className="platform-stats-loading" aria-label="جارٍ تحميل التقرير">
              <Skeleton variant="rounded" width="30%" height={26} />
              <Skeleton variant="rounded" height={48} />
              <Skeleton variant="rounded" height={48} />
            </Paper>
          )}
          {activeResult?.status === 403 && (
            <ReportStatus heading="ليست لديك صلاحية لعرض هذا التقرير" />
          )}
          {activeResult?.error && activeResult.status !== 403 && (
            <ReportStatus heading={activeResult.status === 404 ? "التقرير غير متاح حاليًا" : "تعذّر تحميل التقرير"}
              description={activeResult.status === 404
                ? "ستظهر الإحصائيات عند إتاحة خدمة التقارير."
                : "تعذّر جلب إحصائيات الفترة المحددة."}
              action={<><RefreshRounded fontSize="small" /> إعادة المحاولة</>} onAction={retryReport} />
          )}
          {report && (
            <Stack spacing={1.5}>
              <div className="platform-stats-print-heading">
                <Typography>{toArabicDigits(schoolName)}</Typography>
                <Typography component="h1" variant="h5">{title} — {tabs[tab]}</Typography>
                <Typography>{range}</Typography>
                {countedNoteText && (
                  <Typography variant="caption" color="text.secondary">{countedNoteText}</Typography>
                )}
              </div>
              {emptyRemote ? (
                <ReportStatus heading={remoteEmptyHeading(partialNote)}
                  action={allDays} onAction={() => setScope("all")} />
              ) : (
                <>
                  {!isPreparation && (
                    <>
                      <RemoteSummary summary={report.summary} />
                      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap"
                        gap={1.5} className="platform-stats-controls platform-stats-details">
                        <Typography component="h2" variant="subtitle1" fontWeight={800}>تفاصيل الإحصائيات</Typography>
                        <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
                          <ToggleButtonGroup size="small" exclusive value={breakdown}
                            aria-label="عرض تفاصيل التقرير" onChange={(_, value) => { if (value) setBreakdown(value); }}>
                            {Object.entries(breakdowns).map(([key, item]) => (
                              <ToggleButton key={key} value={key}>{item.label}</ToggleButton>
                            ))}
                          </ToggleButtonGroup>
                          <Select label="المؤشرات" value={metricView} onChange={setMetricView}>
                            {Object.entries(metricViews).map(([key, view]) => (
                              <MenuItem key={key} value={key}>{view.label}</MenuItem>
                            ))}
                          </Select>
                        </Stack>
                      </Stack>
                    </>
                  )}
                  <ReportTable table={table} sort={isPreparation ? sort : undefined}
                    includeExams={isPreparation && includeExams}
                    changeSort={isPreparation ? (key) => setSort((current) => ({
                      key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
                    })) : undefined} />
                </>
              )}
            </Stack>
          )}
        </Stack>
      </Stack>
    </Container>
  );
}
