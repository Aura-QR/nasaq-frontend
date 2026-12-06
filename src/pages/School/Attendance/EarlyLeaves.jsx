import { useEffect, useState } from "react";
import {
  Alert, Autocomplete, Button, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, MenuItem, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { AddRounded, DeleteOutlineRounded } from "@mui/icons-material";
import { toast } from "react-toastify";
import Container from "@/components/Container/Container";
import { getSchoolClassById, getSchoolClassesList, getSchoolClassStudents } from "@/APIs/school/classes";
import { fetchSchoolSettings } from "@/APIs/school/schoolSettings";
import { fetchStageById } from "@/APIs/school/stages";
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

const emptyForm = { classId: "", student: null, fromSlot: "", reason: "", receivedBy: "" };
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
    getSchoolClassesList().then((response) => {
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
      classId,
      studentId: getEntityId(form.student),
      fromSlot: Number(form.fromSlot),
      reason: form.reason.trim(),
      ...(form.receivedBy.trim() && { receivedBy: form.receivedBy.trim() }),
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
      <Stack spacing={2} dir="rtl">
        <Typography variant="h5" component="h1" fontWeight={800}>استئذان الطلاب</Typography>
        {classesError && <Alert severity="error">{classesError}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField label="التاريخ" type="date" size="small" value={date}
            InputLabelProps={{ shrink: true }} onChange={(event) => setDate(event.target.value)} />
          <TextField select label="الفصل" size="small" value={classFilter} sx={{ minWidth: 180 }}
            onChange={(event) => setClassFilter(event.target.value)}>
            <MenuItem value="">كل الفصول</MenuItem>
            {classOptions}
          </TextField>
          <Button variant="contained" startIcon={<AddRounded />} disabled={!date || !classes.length} onClick={openForm}>
            تسجيل استئذان
          </Button>
        </Stack>
        {listError && <Alert severity="error" action={<Button onClick={reload}>إعادة المحاولة</Button>}>{listError}</Alert>}
        <TableContainer component={Paper} aria-busy={loading}>
          <Table size="small" aria-label="استئذان الطلاب">
            <TableHead><TableRow>
              {columns.map((label) => <TableCell key={label}>{label}</TableCell>)}
              <TableCell>الإجراء</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {!listError && !rows.length && <TableRow><TableCell colSpan={8}>
                {loading ? "جاري التحميل…" : date ? "لا توجد استئذانات في التاريخ المحدد" : "اختر تاريخًا"}
              </TableCell></TableRow>}
              {rows.map((row) => (
                <TableRow key={getEntityId(row)}>
                  <TableCell>{row.studentName || personName(row.student || row.studentId)}</TableCell>
                  <TableCell>{row.className || getClassName(row.class || row.classId)
                    || getClassName(classes.find((item) => getEntityId(item) === getEntityId(row.classId))) || "—"}</TableCell>
                  <TableCell>{toArabicDigits(row.fromSlot)}</TableCell>
                  <TableCell>{formatEarlyLeaveTime(row.leftAt)}</TableCell>
                  <TableCell sx={{ overflowWrap: "anywhere", minWidth: 140 }}>{row.reason}</TableCell>
                  <TableCell>{row.receivedBy || "—"}</TableCell>
                  <TableCell>{row.recordedByName || personName(row.recordedBy || row.recordedById)}</TableCell>
                  <TableCell>
                    <IconButton aria-label="حذف الاستئذان" color="error" onClick={() => setDeleting(row)}>
                      <DeleteOutlineRounded />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Stack>

      <Dialog open={open} onClose={() => { if (!busy) setOpen(false); }} fullWidth maxWidth="sm" dir="rtl">
        <form onSubmit={submit}>
          <DialogTitle>تسجيل استئذان</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {formError && <Alert severity="error">{formError}</Alert>}
              {classError && <Alert severity="error">{classError}</Alert>}
              <TextField select required label="الفصل" value={classId} disabled={busy}
                onChange={(event) => changeForm({ classId: event.target.value, student: null, fromSlot: "" })}>
                {classOptions}
              </TextField>
              <Autocomplete options={students} value={form.student} disabled={!classId || loadingClass || busy}
                loading={loadingClass} noOptionsText="لا يوجد طلاب"
                getOptionLabel={getStudentName} getOptionKey={getEntityId}
                isOptionEqualToValue={(option, selected) => getEntityId(option) === getEntityId(selected)}
                onChange={(_, student) => changeForm({ student })}
                renderInput={(params) => <TextField {...params} required label="الطالب" />} />
              <TextField select required label="من الحصة" value={form.fromSlot} disabled={!periodCount || loadingClass || busy}
                onChange={(event) => changeForm({ fromSlot: event.target.value })}>
                {Array.from({ length: periodCount }, (_, index) => (
                  <MenuItem key={index + 1} value={index + 1}>{toArabicDigits(index + 1)}</MenuItem>
                ))}
              </TextField>
              <TextField required multiline minRows={2} label="السبب" value={form.reason}
                disabled={busy} inputProps={{ maxLength: 300 }}
                onChange={(event) => changeForm({ reason: event.target.value })} />
              <TextField label="المستلم" placeholder="الأب، الأم، السائق" value={form.receivedBy}
                disabled={busy} onChange={(event) => changeForm({ receivedBy: event.target.value })} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => setOpen(false)}>إلغاء</Button>
            <Button type="submit" variant="contained" disabled={busy || loadingClass || !form.student
              || !form.fromSlot || Number(form.fromSlot) > periodCount || !form.reason.trim()}>تسجيل استئذان</Button>
          </DialogActions>
        </form>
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
