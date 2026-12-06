import { useEffect, useState } from "react";
import {
  Alert, Autocomplete, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, LinearProgress, MenuItem, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
  useMediaQuery,
} from "@mui/material";
import { AddRounded, DeleteOutlineRounded, EventAvailableOutlined } from "@mui/icons-material";
import { toast } from "react-toastify";
import Container from "@/components/Container/Container";
import { getSchoolClassById, getSchoolClassesList, getSchoolClassStudents } from "@/APIs/school/classes";
import { fetchSchoolSettings } from "@/APIs/school/schoolSettings";
import { fetchStageById } from "@/APIs/school/stages";
import { fetchActiveAcademicYear } from "@/APIs/school/academicYears";
import { toDateInput } from "@/APIs/school/duty";
import {
  createStudentEarlyLeave, deleteStudentEarlyLeave, fetchStudentEarlyLeaves,
} from "@/APIs/school/studentEarlyLeaves";
import {
  extractApiList, extractClass, extractClassStudents, getClassGradeLevelObject, getClassName,
  getClassStageObject, getEntityId, unwrapApiData,
} from "@/utils/school/classData";
import { getStudentName } from "@/utils/school/studentData";
import { toArabicDigits } from "@/utils/arabicDigits";
import { formatEarlyLeaveTime } from "@/utils/earlyLeaveTime";

const emptyForm = { classId: "", student: null, fromSlot: "", reason: "", pickedUpBy: "" };
const columns = ["الطالب", "الفصل", "من الحصة", "وقت الخروج", "السبب", "المستلم", "سجّله"];

const getPeriodCount = async (classResponse) => {
  const classroom = extractClass(classResponse);
  const stage = getClassStageObject(classroom);
  const grade = getClassGradeLevelObject(classroom);
  const stageId = getEntityId(stage || grade?.stageId || grade?.stage || classroom?.stageId || classroom?.stage);
  let count = Number(stage?.periodsPerDay);
  if (!Object.hasOwn(stage ?? {}, "periodsPerDay") && stageId) {
    const response = await fetchStageById(stageId);
    if (response?.status === false) throw new Error(response.message);
    const data = unwrapApiData(response);
    count = Number((data?.stage ?? data)?.periodsPerDay);
  }
  if (Number.isInteger(count) && count > 0) return count;

  const response = await fetchSchoolSettings();
  if (response?.status === false) throw new Error(response.message);
  const data = unwrapApiData(response);
  count = Number((data?.settings ?? data)?.periodsPerDay);
  return Number.isInteger(count) && count > 0 ? count : 8;
};

const personName = (person) =>
  person && typeof person === "object" ? getStudentName(person) : "—";

export default function EarlyLeaves() {
  const compact = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const [date, setDate] = useState(() => toDateInput());
  const [classFilter, setClassFilter] = useState("");
  const [classes, setClasses] = useState([]);
  const [classesError, setClassesError] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [students, setStudents] = useState([]);
  const [periodCount, setPeriodCount] = useState(0);
  const [loadingClass, setLoadingClass] = useState(false);
  const [classError, setClassError] = useState("");
  const [formError, setFormError] = useState("");
  const [conflict, setConflict] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    // Only this year's classes: a leave is recorded today, and last year's
    // classes share this year's names. No active year: every class.
    fetchActiveAcademicYear()
      .then((year) => {
        const yearId = year?.status === false ? "" : getEntityId(unwrapApiData(year));
        return getSchoolClassesList(yearId ? { academicYearId: yearId } : undefined);
      })
      .then((response) => {
        if (!active) return;
        if (response?.status === false) setClassesError(response.message);
        else setClasses(extractApiList(response));
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setRows([]);
    setListError("");
    setLoading(Boolean(date));
    if (date) {
      fetchStudentEarlyLeaves({ date, classId: classFilter || undefined }, controller.signal).then((response) => {
        if (controller.signal.aborted) return;
        if (response?.status === false) setListError(response.message);
        else setRows(extractApiList(response, ["earlyLeaves", "studentEarlyLeaves", "leaves"]));
        setLoading(false);
      });
    }
    return () => controller.abort();
  }, [date, classFilter, revision]);

  const classId = form.classId;
  useEffect(() => {
    let active = true;
    setStudents([]);
    setPeriodCount(0);
    setClassError("");
    setLoadingClass(Boolean(open && classId));
    if (open && classId) {
      const load = async () => {
        try {
          const [roster, classroom] = await Promise.all([
            getSchoolClassStudents(classId),
            getSchoolClassById(classId),
          ]);
          if (!active) return;
          if (roster?.status === false) throw new Error(roster.message);
          if (classroom?.status === false) throw new Error(classroom.message);
          const count = await getPeriodCount(classroom);
          if (!active) return;
          setPeriodCount(count);
          setStudents(extractClassStudents(roster));
        } catch (error) {
          if (active) setClassError(error.message || "تعذر تحميل بيانات الفصل");
        } finally {
          if (active) setLoadingClass(false);
        }
      };
      load();
    }
    return () => { active = false; };
  }, [open, classId]);

  const changeForm = (changes) => {
    setForm((current) => ({ ...current, ...changes }));
    setFormError("");
  };

  const openForm = () => {
    setForm({ ...emptyForm, classId: classFilter });
    setFormError("");
    setOpen(true);
  };

  const reload = () => setRevision((current) => current + 1);
  const save = async (payload) => {
    setBusy(true);
    const response = await createStudentEarlyLeave(payload);
    setBusy(false);
    if (response?.status === false) {
      if (Number(response.statusCode) === 409 && !payload.liftAbsence) {
        setConflict({ payload, message: response.message });
      } else {
        setConflict(null);
        setFormError(response.message);
      }
      return;
    }
    setConflict(null);
    setOpen(false);
    toast.success("تم تسجيل الاستئذان");
    reload();
  };

  const submit = (event) => {
    event.preventDefault();
    if (busy || conflict || !date || !form.student || !form.reason.trim()
      || !form.fromSlot || Number(form.fromSlot) > periodCount) return;
    save({
      date,
      studentId: getEntityId(form.student),
      fromSlot: Number(form.fromSlot),
      reason: form.reason.trim(),
      ...(form.pickedUpBy.trim() && { pickedUpBy: form.pickedUpBy.trim() }),
    });
  };

  const remove = async () => {
    setBusy(true);
    const response = await deleteStudentEarlyLeave(getEntityId(deleting));
    setBusy(false);
    if (response?.status === false) {
      toast.error(response.message);
      return;
    }
    setDeleting(null);
    toast.success("تم حذف الاستئذان");
    reload();
  };

  const classOptions = classes.map((item) => (
    <MenuItem key={getEntityId(item)} value={getEntityId(item)}>{getClassName(item)}</MenuItem>
  ));

  return (
    <Container>
      <Stack gap={2.5} dir="rtl" sx={{ minWidth: 0, "@media (max-width: 768px)": { pt: 6.5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} gap={2} justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}>
          <Typography variant="h5" component="h1" fontWeight={800}>استئذان الطلاب</Typography>
          <Button variant="contained" disableElevation disabled={!date || !classes.length} onClick={openForm}
            sx={{ gap: 1, px: 2.5, minHeight: 44 }}>
            <AddRounded fontSize="small" />
            تسجيل استئذان
          </Button>
        </Stack>
        {classesError && <Alert severity="error">{classesError}</Alert>}
        <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: 3 }}>
          <Stack direction={{ xs: "column", md: "row" }} alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between" gap={2} sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack gap={0.5}>
              <Typography component="h2" fontWeight={800}>سجل الاستئذانات</Typography>
              {!loading && !listError && date && (
                <Typography variant="body2" color="text.secondary" role="status">
                  عدد الاستئذانات {toArabicDigits(rows.length)}
                </Typography>
              )}
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
              <TextField label="التاريخ" type="date" size="small" value={date}
                sx={{ minWidth: { sm: 180 } }} InputLabelProps={{ shrink: true }}
                onChange={(event) => setDate(event.target.value)} />
              <TextField select label="الفصل" size="small" value={classFilter} sx={{ minWidth: { sm: 190 } }}
                InputLabelProps={{ shrink: true }} SelectProps={{ displayEmpty: true }}
                onChange={(event) => setClassFilter(event.target.value)}>
                <MenuItem value="">كل الفصول</MenuItem>
                {classOptions}
              </TextField>
            </Stack>
          </Stack>
          {loading && <LinearProgress aria-label="جاري تحميل الاستئذانات" />}
          {listError && (
            <Alert severity="error" sx={{ mx: 2, mb: 2 }}
              action={<Button onClick={reload}>إعادة المحاولة</Button>}>{listError}</Alert>
          )}
          {!loading && !listError && !rows.length && (
            <Stack alignItems="center" gap={1} sx={{ px: 2, py: 5, borderTop: 1, borderColor: "divider" }}>
              <EventAvailableOutlined color="action" sx={{ fontSize: 36 }} />
              <Typography color="text.secondary">
                {date ? "لا توجد استئذانات في التاريخ المحدد" : "اختر تاريخًا لعرض الاستئذانات"}
              </Typography>
            </Stack>
          )}
          {rows.length > 0 && (
            <TableContainer tabIndex={0} role="region" aria-label="سجل الاستئذانات">
              <Table size="small" aria-label="استئذان الطلاب" sx={{
                minWidth: 740,
                "& .MuiTableCell-root": { textAlign: "start", py: 1.5 },
                "& .MuiTableCell-head": { bgcolor: "action.hover", fontWeight: 700, whiteSpace: "nowrap" },
                "& .MuiTableRow-root:last-child .MuiTableCell-body": { borderBottom: 0 },
              }}>
                <TableHead><TableRow>
                  {columns.map((label) => <TableCell key={label} scope="col">{label}</TableCell>)}
                  <TableCell scope="col">الإجراء</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={getEntityId(row)} hover>
                      <TableCell component="th" scope="row" sx={{ fontWeight: 700, minWidth: 130 }}>
                        {row.studentName || personName(row.student || row.studentId)}
                      </TableCell>
                      <TableCell>{row.className || getClassName(row.class || row.classId)
                        || getClassName(classes.find((item) => getEntityId(item) === getEntityId(row.classId))) || "—"}</TableCell>
                      <TableCell>{toArabicDigits(row.fromSlot)}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatEarlyLeaveTime(row.leftAt)}</TableCell>
                      <TableCell sx={{ overflowWrap: "anywhere", minWidth: 140, maxWidth: 320 }}>{row.reason}</TableCell>
                      <TableCell>{row.pickedUpBy || "—"}</TableCell>
                      <TableCell>{row.recordedByName || personName(row.recordedBy || row.recordedById)}</TableCell>
                      <TableCell>
                        <Tooltip title="حذف الاستئذان">
                          <IconButton aria-label="حذف الاستئذان" color="error" onClick={() => setDeleting(row)}>
                            <DeleteOutlineRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>

      <Dialog open={open} onClose={() => { if (!busy) setOpen(false); }} fullWidth fullScreen={compact}
        maxWidth="sm" dir="rtl" aria-labelledby="early-leave-dialog-title">
        <Box component="form" onSubmit={submit} sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <DialogTitle id="early-leave-dialog-title" sx={{ fontWeight: 800 }}>تسجيل استئذان</DialogTitle>
          <DialogContent dividers>
            <Stack gap={2} sx={{ pt: 0.5 }}>
              <Typography variant="body2" color="text.secondary">تاريخ الاستئذان <bdi>{date}</bdi></Typography>
              {formError && <Alert severity="error">{formError}</Alert>}
              {classError && <Alert severity="error">{classError}</Alert>}
              {loadingClass && <LinearProgress aria-label="جاري تحميل بيانات الفصل" />}
              <TextField select required label="الفصل" value={classId} disabled={busy}
                onChange={(event) => changeForm({ classId: event.target.value, student: null, fromSlot: "" })}>
                {classOptions}
              </TextField>
              <Autocomplete options={students} value={form.student} disabled={!classId || loadingClass || busy}
                loading={loadingClass} noOptionsText="لا يوجد طلاب"
                getOptionLabel={getStudentName} getOptionKey={getEntityId}
                isOptionEqualToValue={(option, selected) => getEntityId(option) === getEntityId(selected)}
                onChange={(_, student) => changeForm({ student })}
                renderInput={(params) => <TextField {...params} required label="الطالب"
                  helperText={!classId ? "اختَر الفصل أولًا" : undefined}
                  placeholder={classId ? "ابحث باسم الطالب" : undefined} />} />
              <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
                <TextField select fullWidth required label="من الحصة" value={form.fromSlot} disabled={!periodCount || loadingClass || busy}
                  onChange={(event) => changeForm({ fromSlot: event.target.value })}>
                  {Array.from({ length: periodCount }, (_, index) => (
                    <MenuItem key={index + 1} value={index + 1}>{toArabicDigits(index + 1)}</MenuItem>
                  ))}
                </TextField>
                <TextField fullWidth label="المستلم (اختياري)" placeholder="الأب، الأم، السائق" value={form.pickedUpBy} inputProps={{ maxLength: 120 }}
                  disabled={busy} onChange={(event) => changeForm({ pickedUpBy: event.target.value })} />
              </Stack>
              <TextField required multiline minRows={3} label="السبب" value={form.reason}
                disabled={busy} inputProps={{ maxLength: 300 }}
                helperText={`${toArabicDigits(form.reason.length)} / ${toArabicDigits(300)} حرف`}
                onChange={(event) => changeForm({ reason: event.target.value })} />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ gap: 1, px: 3, py: 2 }}>
            <Button disabled={busy} onClick={() => setOpen(false)}>إلغاء</Button>
            <Button type="submit" variant="contained" disabled={busy || loadingClass || !form.student
              || !form.fromSlot || Number(form.fromSlot) > periodCount || !form.reason.trim()} sx={{ gap: 1 }}>
              {busy && <CircularProgress size={16} color="inherit" />}
              {busy ? "جاري التسجيل…" : "تسجيل استئذان"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(conflict)} onClose={() => { if (!busy) setConflict(null); }} dir="rtl">
        <DialogTitle>تسجيل الاستئذان وإلغاء الغياب</DialogTitle>
        <DialogContent>{conflict?.message}</DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setConflict(null)}>إلغاء</Button>
          <Button disabled={busy} variant="contained" onClick={() => save({ ...conflict.payload, liftAbsence: true })}>
            تسجيل الاستئذان وإلغاء الغياب
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleting)} onClose={() => { if (!busy) setDeleting(null); }} dir="rtl">
        <DialogTitle>حذف الاستئذان؟</DialogTitle>
        <DialogContent>لن يُعاد تسجيل الغياب تلقائيًا.</DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setDeleting(null)}>إلغاء</Button>
          <Button disabled={busy} color="error" onClick={remove}>حذف</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
