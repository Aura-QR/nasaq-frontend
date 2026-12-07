import { useEffect, useState } from "react";
import { useAuthUser } from "react-auth-kit";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, MenuItem,
  Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableFooter,
  TableHead, TableRow, TableSortLabel, Tabs, TextField, ToggleButton,
  ToggleButtonGroup, Tooltip, Typography,
} from "@mui/material";
import { fetchAcademicYears } from "@/APIs/school/academicYears";
import { fetchStages } from "@/APIs/school/stages";
import { fetchTerms } from "@/APIs/school/terms";
import { toArabicDigits } from "@/utils/arabicDigits";
import { downloadXlsx } from "@/utils/exportXlsx";
import { getSchoolSessionInfo } from "@/utils/school/schoolSession";
import {
  breakdowns, displayCell, fetchPlatformReport, formatDate, formatRate, formatValue,
  monthRange, preparationTable, remoteTable, statuses,
} from "./reportData";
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
const optionsFrom = (result, key) => {
  if (result.status === false) throw new Error(result.message);
  const data = result.data;
  return Array.isArray(data) ? data : data?.[key] ?? data?.items ?? data?.docs ?? data?.results ?? [];
};

function Select({ label, value, onChange, children }) {
  return (
    <TextField select size="small" label={label} value={value}
      onChange={(event) => onChange(event.target.value)} sx={{ minWidth: 180 }}>
      {children}
    </TextField>
  );
}

function RemoteSummary({ summary }) {
  const value = (key) => formatValue(summary[key]);
  const cards = [
    ["الحصص", [
      "عدد الحصص " + value("lessons"),
      summary.lessonsWithLink != null && "بها رابط " + value("lessonsWithLink"),
    ]],
    ["الحضور", [
      "حضور المعلمات " + value("teacherPresentDays") + " من " + value("teacherExpectedDays") +
        " يومًا (" + formatRate(summary.teacherAttendanceRate) + ")",
      "منها عن بُعد " + value("teacherRemoteDays"),
      "نسبة حضور الطالبات " + formatRate(summary.studentAttendanceRate),
    ]],
    ["التفاعل", [
      "الواجبات المسلّمة " + value("homeworkSubmitted") + " من " + value("homeworkStudents") + " طالبات",
      "الاختبارات المُنجزة " + value("quizzesCompleted"),
      "نسبة المشاركة " + formatRate(summary.participationRate),
    ]],
  ];
  return (
    <>
      <Box className="platform-stats-cards">
        {cards.map(([label, lines]) => (
          <Paper key={label} variant="outlined" sx={{ p: 2 }}>
            <Typography component="h3" variant="subtitle1" fontWeight={800} gutterBottom>{label}</Typography>
            {lines.filter(Boolean).map((line) => <Typography key={line} variant="body2">{line}</Typography>)}
          </Paper>
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary">
        روابط الحصص محسوبة وفق الروابط الحالية للمعلمات
      </Typography>
    </>
  );
}

function ReportTable({ table, sort, changeSort, includeExams }) {
  const { rows, columns, totals } = table;
  const renderCells = (row, tooltips) => columns.map(({ key }) => {
    const value = displayCell(key, row[key]);
    return (
      <TableCell key={key} align="right">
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
    <TableContainer component={Paper} variant="outlined" className="platform-stats-table">
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map(({ key, header }) => (
              <TableCell key={key} align="right" sortDirection={sort?.key === key ? sort.direction : false}>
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

export default function PlatformStats() {
  const authUser = useAuthUser();
  const { schoolName } = getSchoolSessionInfo(authUser());
  const [tab, setTab] = useState("remote");
  const [mode, setMode] = useState("current");
  const [termId, setTermId] = useState("");
  const [month, setMonth] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [scope, setScope] = useState("remote");
  const [stageId, setStageId] = useState("");
  const [breakdown, setBreakdown] = useState("byDay");
  const [selected, setSelected] = useState(["approved", "pending"]);
  const [includeExams, setIncludeExams] = useState(true);
  const [search, setSearch] = useState("");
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
    let active = true;
    fetchStages().then((response) => {
      if (active) setStages(optionsFrom(response, "stages"));
    }).catch(() => {
      if (active) setStagesError("تعذر تحميل المراحل الدراسية");
    });
    return () => { active = false; };
  }, []);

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
  const paramsKey = periodParams && JSON.stringify(tab === "remote"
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
        setResult({ key: requestKey, error: error.response?.data?.message || error.message || "تعذر تحميل التقرير" });
      }
    });
    return () => controller.abort();
  }, [paramsKey, requestKey, tab]);

  const activeResult = result?.key === requestKey ? result : null;
  const report = activeResult?.report;
  const range = report ? "من " + formatDate(report.period.from) + " إلى " + formatDate(report.period.to) : "";
  const isPreparation = tab === "preparation";
  const emptyRemote = tab === "remote" && scope === "remote" && report?.summary.days === 0;
  const table = isPreparation
    ? preparationTable(report?.teachers ?? [], selected, includeExams, search, sort)
    : remoteTable(report, breakdown);
  const selectedTerm = terms.find((term) => getId(term) === termId);
  const termLabel = report?.period.termName ?? (mode === "term" ? selectedTerm?.name : "");
  const reportTitle = toArabicDigits((isPreparation ? "إحصائية تحضير المعلمات" : tabs.remote) +
    " — " + (termLabel || range));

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
          search.trim() && "المعلمة — " + search.trim(),
        ].filter(Boolean).join(" · ")
        : [scope === "all" ? allDays : "أيام التعليم عن بُعد فقط",
          stages.find((stage) => getId(stage) === stageId)?.name ?? "جميع المراحل",
          breakdowns[breakdown].label].join(" · ");
      await downloadXlsx({
        fileName: title + " - " + tabs[tab],
        sheetName: tabs[tab],
        title: reportTitle,
        subtitle: toArabicDigits(filters),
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
    <Stack component="section" className="platform-stats" dir="rtl" spacing={2} sx={{ p: 2.5 }}>
      <Typography component="h1" variant="h5" fontWeight={800} className="platform-stats-controls">{title}</Typography>
      <Paper variant="outlined" className="platform-stats-controls" sx={{ p: 2 }}>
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
            <Button variant="outlined" disabled={!report || emptyRemote || exporting} onClick={exportReport}>تصدير Excel</Button>
            <Button variant="outlined" disabled={!report} onClick={() => window.print()}>طباعة / PDF</Button>
          </Stack>
          {range && <Typography color="text.secondary">{range}</Typography>}
          {invalidDates && <Alert severity="warning">تاريخ نهاية الفترة يجب أن يكون في تاريخ البدء أو بعده</Alert>}
          {mode === "term" && termsError && <Alert severity="error">{termsError}</Alert>}
          {exportError && <Alert severity="error">{exportError}</Alert>}
        </Stack>
      </Paper>
      <Tabs value={tab} onChange={(_, value) => { setTab(value); setExportError(""); }}
        aria-label={title} className="platform-stats-controls">
        {Object.entries(tabs).map(([key, label]) => <Tab key={key} value={key} label={label} />)}
      </Tabs>
      <Paper variant="outlined" className="platform-stats-controls" sx={{ p: 2 }}>
        {isPreparation ? (
          <Stack gap={1.5}>
            <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} role="group" aria-label="حالة التحضير">
              <Typography variant="body2">حالة التحضير</Typography>
              {Object.entries(statuses).map(([status, label]) => (
                <Chip key={status} label={label} clickable aria-pressed={selected.includes(status)}
                  disabled={selected.length === 1 && selected.includes(status)}
                  color={selected.includes(status) ? "primary" : "default"}
                  variant={selected.includes(status) ? "filled" : "outlined"} onClick={() => toggleStatus(status)} />
              ))}
            </Stack>
            <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
              <FormControlLabel label="احتساب اختبارات صفحة الاختبارات"
                control={<Checkbox checked={includeExams} onChange={(event) => setIncludeExams(event.target.checked)} />} />
              <TextField size="small" label="البحث باسم المعلمة" type="search" value={search}
                onChange={(event) => setSearch(event.target.value)} />
            </Stack>
          </Stack>
        ) : (
          <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
            <Select label="الأيام" value={scope} onChange={setScope}>
              <MenuItem value="remote">أيام التعليم عن بُعد فقط</MenuItem>
              <MenuItem value="all">{allDays}</MenuItem>
            </Select>
            <Select label="المرحلة" value={stageId} onChange={setStageId}>
              <MenuItem value="">جميع المراحل</MenuItem>
              {stages.map((stage) => <MenuItem key={getId(stage)} value={getId(stage)}>{toArabicDigits(stage.name)}</MenuItem>)}
            </Select>
            {stagesError && <Alert severity="error">{stagesError}</Alert>}
          </Stack>
        )}
      </Paper>
      {paramsKey && !activeResult && <CircularProgress size={28} aria-label="جارٍ تحميل التقرير" />}
      {activeResult?.error && (
        <Alert severity="error" action={<Button color="inherit" onClick={() => setRetry((count) => count + 1)}>إعادة المحاولة</Button>}>
          {activeResult.error}
        </Alert>
      )}
      {report && (
        <Stack spacing={1.5}>
          <div className="platform-stats-print-heading">
            <Typography>{toArabicDigits(schoolName)}</Typography>
            <Typography component="h1" variant="h5">{title} — {tabs[tab]}</Typography>
            <Typography>{range}</Typography>
          </div>
          {emptyRemote ? (
            <Alert severity="info" action={<Button className="platform-stats-controls" onClick={() => setScope("all")}>{allDays}</Button>}>
              لا توجد أيام تعليم عن بُعد في هذه الفترة
            </Alert>
          ) : (
            <>
              {!isPreparation && (
                <>
                  <RemoteSummary summary={report.summary} />
                  <ToggleButtonGroup size="small" exclusive value={breakdown} className="platform-stats-controls"
                    aria-label="عرض تفاصيل التقرير" onChange={(_, value) => { if (value) setBreakdown(value); }}>
                    {Object.entries(breakdowns).map(([key, item]) => (
                      <ToggleButton key={key} value={key}>{item.label}</ToggleButton>
                    ))}
                  </ToggleButtonGroup>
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
  );
}
