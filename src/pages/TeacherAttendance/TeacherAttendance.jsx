import {

  Alert,

  Box,

  Button,

  Checkbox,

  Chip,

  CircularProgress,

  IconButton,

  MenuItem,

  Paper,

  Stack,

  TextField,

  Tooltip,

  Typography,

} from "@mui/material";
import { toArabicDigits } from "@/utils/arabicDigits";
import { formatEarlyLeaveTime } from "@/utils/earlyLeaveTime";

import {

  ArrowBackRounded,

  AssessmentRounded,

  GroupsRounded,

  RefreshRounded,

  SaveRounded,

  SchoolRounded,

} from "@mui/icons-material";

import {

  memo,

  useCallback,

  useEffect,

  useMemo,

  useRef,

  useState,

} from "react";

import { useAuthUser } from "react-auth-kit";

import { useNavigate, useSearchParams } from "react-router-dom";

import { toast } from "react-toastify";

import { fetchLectureAttendanceSheet } from "@/APIs/school/attendance";

import { saveDailyTrackingBulk } from "@/APIs/school/dailyTracking";

import { fetchLectures } from "@/APIs/school/lectures";

import { fetchMyDay } from "@/APIs/school/notifications";

import nasaqLogo from "../../images/wadq-logo.png";
import { colorTokens } from "../../utils/theme/colorTokens.js";



const DATE_LOCALE = "ar-SA-u-nu-latn";

const DAY_LABELS = {

  sunday: "الأحد",

  monday: "الاثنين",

  tuesday: "الثلاثاء",

  wednesday: "الأربعاء",

  thursday: "الخميس",

  friday: "الجمعة",

  saturday: "السبت",

};



// Schedule periods recur weekly. Keep the currently viewed week (Sunday–Saturday)
// when switching periods instead of persisting a different weekday's date.
const WEEKDAY_INDEX = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6,
};

const lectureWeekday = (lecture) => {
  const raw = String(lecture?.dayOfWeek || lecture?.day || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(WEEKDAY_INDEX, raw) ? WEEKDAY_INDEX[raw] : null;
};

const dateWeekday = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date.getDay();
};

const dateForLectureInWeek = (value, lecture) => {
  const weekday = lectureWeekday(lecture);
  const current = dateWeekday(value);
  if (weekday === null || current === null || lecture?.isCover) return value;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + weekday - current);
  return formatLocalDate(date);
};

const normalizeId = (value) => {

  if (value && typeof value === "object") {

    return String(value._id || value.id || "").trim();

  }

  return String(value || "").trim();

};



const isMongoId = (value) => /^[a-f\d]{24}$/i.test(normalizeId(value));



const formatLocalDate = (date = new Date()) => [

  date.getFullYear(),

  String(date.getMonth() + 1).padStart(2, "0"),

  String(date.getDate()).padStart(2, "0"),

].join("-");



const formatDisplayDate = (value) => {

  if (!value) return "";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(DATE_LOCALE, {

    weekday: "long",

    day: "numeric",

    month: "long",

    year: "numeric",

  }).format(date);

};



const isFailedResponse = (response) =>

  typeof response === "string" ||

  response?.status === false ||

  Number(response?.statusCode) >= 400;



const getErrorMessage = (response, fallback) =>

  (typeof response === "string" && response) ||

  response?.message ||

  response?.data?.message ||

  response?.error ||

  fallback;



const resolveTeacherId = (authRoot, currentUser) => {

  const candidates = [

    authRoot?.teacherId,

    authRoot?.teacher,

    authRoot?.profile,

    authRoot?.user?.teacherId,

    authRoot?.user?.teacher,

    currentUser?.teacherId,

    currentUser?.teacher,

    currentUser?.profile,

    currentUser?._id,

    currentUser?.id,

  ];

  return candidates.map(normalizeId).find(isMongoId) || "";

};



const extractLectures = (response) => {

  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;

  return payload?.docs || payload?.lectures || payload?.items || payload?.results || [];

};



const getClassId = (lecture) =>

  normalizeId(lecture?.classId || lecture?.class || lecture?.classroom || lecture?.schoolClass);



const getClassName = (lecture) => {

  if (lecture?.className) return lecture.className;

  const value = lecture?.classId || lecture?.class || lecture?.classroom || lecture?.schoolClass;

  if (!value || typeof value !== "object") return "فصل غير محدد";

  return value?.name || value?.className || value?.title || value?.roomNumber || "فصل غير محدد";

};



const getSubjectName = (lecture) => {

  const offering = lecture?.subjectOfferingId || lecture?.subjectOffering;

  const subject = lecture?.subjectId || lecture?.subject || offering?.subjectId || offering?.subject;

  return subject?.subjectName || subject?.name || offering?.subjectName || lecture?.subjectName || "مادة غير محددة";

};



// A period covered for an absent colleague, from GET /duty/my-day. It only

// exists for that date, so it is listed alongside the teacher's own periods

// rather than fetched with them.

const toCoverLecture = (slot) => ({

  _id: slot.lectureId,

  slot: slot.slot,

  subjectName: slot.subjectName,

  classId: { name: slot.className },

  isCover: true,

  coveringFor: slot.coveringFor,

});



/** «نشاط غير دراسي»: subject offering populated down to the subject. */
const isActivityLecture = (lecture) => {
  const offering = lecture?.subjectOfferingId || lecture?.subjectOffering;
  const subject = lecture?.subjectId || lecture?.subject || offering?.subjectId || offering?.subject;
  return Boolean(subject && typeof subject === "object" && subject.isActivity === true);
};

const getLectureLabel = (lecture) => {

  if (lecture?.isCover) {

    return [

      getSubjectName(lecture),

      getClassName(lecture),

      lecture.slot ? `الحصة ${lecture.slot}` : "",

      lecture.coveringFor ? `احتياط عن ${lecture.coveringFor}` : "احتياط",

    ].filter(Boolean).join(" · ");

  }

  const day = DAY_LABELS[String(lecture?.dayOfWeek || lecture?.day || "").toLowerCase()] || lecture?.dayOfWeek || "";

  const slot = lecture?.slot || lecture?.period || lecture?.slotNumber;

  return [getSubjectName(lecture), getClassName(lecture), slot ? `الحصة ${slot}` : "", day]

    .filter(Boolean)

    .join(" · ");

};



const normalizeSheet = (response) => {

  const body = response?.data ?? response;

  const data = body?.data ?? body;

  return data && typeof data === "object" ? data : null;

};



const serializeRows = (rows) =>

  JSON.stringify(

    rows.map((row) => ({

      studentId: row.studentId,

      absent: row.absent,

      participation: row.participation,

      homework: row.homework,

      quizScore: row.quizScore,

    }))

  );



const TrackingRow = memo(function TrackingRow({ row, index, disabled, onChange, quizMaxScore }) {

  const absent = row.absent === true;
  const onLeave = row.onLeave;
  const rowDisabled = disabled || onLeave;




  return (

    <Paper

      elevation={0}

      sx={{

        display: "grid",

        gridTemplateColumns: { xs: "minmax(150px,1fr) repeat(4,58px)", md: "minmax(260px,1fr) repeat(4,110px)" },

        alignItems: "center",

        minWidth: { xs: 470, md: 720 },

        border: "1px solid rgba(36,74,112,.08)",

        borderRadius: "14px",

        overflow: "hidden",

        backgroundColor: onLeave ? "#f7f9fb" : absent ? "rgba(196,69,69,.035)" : "#fff",

      }}

    >

      <Box sx={{ px: 1.4, py: 1.1, minWidth: 0 }}>

        <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap" useFlexGap>
          <Typography noWrap sx={{ fontSize: "11px", fontWeight: 900, color: "#122F4D" }}>
            {index + 1}. {row.name}
          </Typography>
          {onLeave && (
            <Tooltip describeChild title={[formatEarlyLeaveTime(row.earlyLeave.leftAt), row.earlyLeave.reason].filter(Boolean).join(" · ")}>
              <Chip label="مستأذن" size="small" tabIndex={0} />
            </Tooltip>
          )}
        </Stack>
        {row.earlyLeave && !onLeave && (
          <Typography variant="caption" color="text.secondary">
            يستأذن من الحصة {toArabicDigits(row.earlyLeave.fromSlot)}
          </Typography>
        )}

        <Typography noWrap sx={{ mt: .2, color: "#8B96A3", fontSize: "8.5px" }}>

          {row.schoolEmail || `رقم الطالب: ${row.studentId.slice(-6)}`}

        </Typography>

      </Box>



      <Box sx={{ display: "grid", placeItems: "center" }}>

        <Checkbox

          checked={!onLeave && !absent}

          disabled={rowDisabled}

          onChange={(event) => onChange(row.studentId, "attendance", event.target.checked)}

          inputProps={{ "aria-label": `حضور ${row.name}` }}

          sx={{ color: "rgba(36,74,112,.3)", "&.Mui-checked": { color: "#25865A" } }}

        />

      </Box>

      <Box sx={{ display: "grid", placeItems: "center" }}>

        <Checkbox

          checked={row.participation === true}

          disabled={rowDisabled || absent}

          onChange={(event) => onChange(row.studentId, "participation", event.target.checked)}

          sx={{ "&.Mui-checked": { color: "#214E78" } }}

        />

      </Box>

      <Box sx={{ display: "grid", placeItems: "center" }}>

        <Checkbox

          checked={row.homework === true}

          disabled={rowDisabled || absent}

          onChange={(event) => onChange(row.studentId, "homework", event.target.checked)}

          sx={{ "&.Mui-checked": { color: "#B9821D" } }}

        />

      </Box>

      <Box sx={{ display: "grid", placeItems: "center", px: .5 }}>
        <TextField size="small" type="number" value={row.quizScore ?? ""}
          disabled={rowDisabled || absent} onChange={(e) => onChange(row.studentId, "quizScore", e.target.value === "" ? null : Number(e.target.value))}
          inputProps={{ min: 0, max: quizMaxScore === "" ? undefined : Number(quizMaxScore), step: "any", "aria-label": `درجة اختبار ${row.name}` }}
          sx={{ maxWidth: 90 }} />
      </Box>

    </Paper>

  );

});



const TeacherAttendance = () => {

  const navigate = useNavigate();

  const getAuthUser = useAuthUser();

  const [searchParams, setSearchParams] = useSearchParams();

  const authValue = getAuthUser?.();
  const authRoot = useMemo(() => authValue || {}, [authValue]);

  const currentUser = authRoot?.user || authRoot;

  const role = String(currentUser?.role || authRoot?.role || "").trim().toUpperCase();

  const isCoverAdmin = role === "SUPERVISOR" || role === "MANAGER";

  const teacherId = useMemo(() => resolveTeacherId(authRoot, currentUser), [authRoot, currentUser]);



  const [selectedDate, setSelectedDate] = useState(searchParams.get("date") || formatLocalDate());

  const [lectures, setLectures] = useState([]);

  const [selectedLectureId, setSelectedLectureId] = useState(searchParams.get("lectureId") || "");
  // The URL is initial navigation context, not an instruction to reselect a
  // lecture every time a date-dependent request finishes.
  const selectedLectureIdRef = useRef(searchParams.get("lectureId") || "");
  const requestedClassIdRef = useRef(searchParams.get("classId") || "");
  const initialDateAlignmentDoneRef = useRef(false);

  const [sheet, setSheet] = useState(null);
  const [quizMaxScore, setQuizMaxScore] = useState("");
  const initialQuizMaxRef = useRef("");

  const [rows, setRows] = useState([]);

  const initialRowsRef = useRef("[]");
  const sheetRequestRef = useRef(0);

  const [loadingLectures, setLoadingLectures] = useState(true);

  const [loadingSheet, setLoadingSheet] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");



  const selectedLecture = useMemo(

    () => lectures.find((lecture) => normalizeId(lecture) === selectedLectureId) || null,

    [lectures, selectedLectureId]

  );
  const selectedSlot = selectedLecture?.slot ?? selectedLecture?.period ?? selectedLecture?.slotNumber;



  const currentSerialized = useMemo(() => serializeRows(rows), [rows]);

  const hasChanges = currentSerialized !== initialRowsRef.current || String(quizMaxScore) !== initialQuizMaxRef.current;



  const filteredRows = useMemo(() => {

    const query = search.trim().toLowerCase();

    if (!query) return rows;

    return rows.filter((row) => [row.name, row.schoolEmail, row.studentId].filter(Boolean).join(" ").toLowerCase().includes(query));

  }, [rows, search]);



  const counts = useMemo(() => {

    const total = rows.length;

    const absent = rows.filter((row) => !row.onLeave && row.absent === true).length;
    const onLeave = rows.filter((row) => row.onLeave).length;

    return { total, absent, present: total - absent - onLeave };

  }, [rows]);



  const loadLectures = useCallback(async () => {

    setLoadingLectures(true);

    setError("");

    try {

      if (!teacherId) throw new Error(
        isCoverAdmin
          ? "تعذر تحديد حساب المستخدم الحالي"
          : "تعذر تحديد حساب المعلم الحالي"
      );

      let list = [];

      if (isCoverAdmin) {
        const dayResponse = await fetchMyDay(selectedDate);
        if (isFailedResponse(dayResponse)) {
          throw new Error(getErrorMessage(dayResponse, "تعذر تحميل حصص الاحتياط"));
        }

        const day = dayResponse?.data ?? dayResponse;
        list = (day?.slots ?? [])
          .filter((slot) => slot.kind === "cover" && isMongoId(slot.lectureId) && !slot.isActivity)
          .map(toCoverLecture);
      } else {
        const response = await fetchLectures(
          { teacherId, page: 1, limit: 500 },
          { force: true }
        );

        if (isFailedResponse(response)) {
          throw new Error(getErrorMessage(response, "تعذر تحميل حصص المعلم"));
        }

        // Breakfast, play: on the timetable but nothing to record — the server
        // refuses a save on them, so they are not offered here.
        const own = extractLectures(response).filter((lecture) => !isActivityLecture(lecture));

        const dayResponse = await fetchMyDay(selectedDate);
        const covers = (dayResponse?.status ? dayResponse.data?.slots || [] : [])
          .filter((slot) => slot.kind === "cover" && isMongoId(slot.lectureId) && !slot.isActivity)
          .map(toCoverLecture);

        list = [...covers, ...own];
      }

      setLectures(list);



      const requestedLectureId = selectedLectureIdRef.current;
      const requestedClassId = requestedClassIdRef.current;
      const requestedLecture = list.find((item) => normalizeId(item) === requestedLectureId);
      const classMatches = requestedClassId
        ? list.filter((item) => getClassId(item) === requestedClassId)
        : list;
      const nextLecture = requestedLecture || classMatches[0] || list[0] || null;
      const nextLectureId = normalizeId(nextLecture || "");
      selectedLectureIdRef.current = nextLectureId;
      setSelectedLectureId((previous) => previous === nextLectureId ? previous : nextLectureId);

      // Align a deep-linked lecture on initial load only. Subsequent date
      // changes must not re-trigger alignment back to the original URL day.
      if (!initialDateAlignmentDoneRef.current && nextLecture) {
        initialDateAlignmentDoneRef.current = true;
        const correctDate = dateForLectureInWeek(selectedDate, nextLecture);
        if (correctDate !== selectedDate) setSelectedDate(correctDate);
      }

    } catch (requestError) {

      setLectures([]);

      selectedLectureIdRef.current = "";
      setSelectedLectureId("");

      setError(requestError?.message || "حدث خطأ أثناء تحميل الحصص");

    } finally {

      setLoadingLectures(false);

    }

  }, [teacherId, isCoverAdmin, selectedDate]);



  const loadSheet = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++sheetRequestRef.current;

    if (!isMongoId(selectedLectureId) || !selectedDate) {
      setLoadingSheet(false);

      setSheet(null);

      setRows([]);

      initialRowsRef.current = "[]";

      return;

    }

    if (!silent) setLoadingSheet(true);

    setError("");

    try {

      const response = await fetchLectureAttendanceSheet(selectedLectureId, selectedDate);
      if (requestId !== sheetRequestRef.current) return;

      if (isFailedResponse(response)) throw new Error(getErrorMessage(response, "تعذر تحميل كشف المتابعة"));

      const data = normalizeSheet(response);
      const slot = Number(data?.lecture?.slot ?? data?.slot ?? selectedSlot);

      const nextRows = (Array.isArray(data?.students) ? data.students : []).map((student) => {
        const earlyLeave = student?.earlyLeave;
        const onLeave = Number(earlyLeave?.fromSlot) > 0 && slot >= Number(earlyLeave.fromSlot);
        return {
          studentId: normalizeId(student),
          name: student?.name || student?.fullName || "طالب",
          schoolEmail: student?.schoolEmail || student?.email || "",
          earlyLeave,
          onLeave,
          absent: onLeave ? false : student?.absent,
          participation: onLeave ? false : student?.participation,
          homework: onLeave ? false : student?.homework,
          quizScore: onLeave ? null : student?.quizScore ?? null,
        };
      });

      setSheet(data);

      setRows(nextRows);
      setQuizMaxScore(data?.quizMaxScore ?? "");
      initialQuizMaxRef.current = String(data?.quizMaxScore ?? "");

      initialRowsRef.current = serializeRows(nextRows);

    } catch (requestError) {
      if (requestId !== sheetRequestRef.current) return;

      setSheet(null);

      setRows([]);

      initialRowsRef.current = "[]";

      setError(requestError?.message || "حدث خطأ أثناء تحميل كشف المتابعة");

    } finally {

      if (requestId === sheetRequestRef.current) setLoadingSheet(false);

    }

  }, [selectedLectureId, selectedDate, selectedSlot]);



  useEffect(() => { loadLectures(); }, [loadLectures]);

  useEffect(() => {
    loadSheet();
    return () => { sheetRequestRef.current += 1; };
  }, [loadSheet]);



  useEffect(() => {

    const next = new URLSearchParams(searchParams);

    if (selectedLectureId) next.set("lectureId", selectedLectureId); else next.delete("lectureId");

    if (selectedLecture) {

      const classId = getClassId(selectedLecture);

      if (classId) {
        requestedClassIdRef.current = classId;
        next.set("classId", classId);
      }

    }

    next.set("date", selectedDate);

    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });

  }, [selectedLectureId, selectedDate, selectedLecture, searchParams, setSearchParams]);



  useEffect(() => {

    const warn = (event) => {

      if (!hasChanges) return;

      event.preventDefault();

      event.returnValue = "";

    };

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);

  }, [hasChanges]);



  const confirmDiscard = () =>

    !hasChanges || window.confirm("لديك تغييرات غير محفوظة في المتابعة. هل تريد المتابعة بدون حفظ؟");



  const updateRow = useCallback((studentId, field, value) => {

    setRows((current) => current.map((row) => {

      if (row.studentId !== studentId || row.onLeave) return row;

      if (field === "attendance") {

        if (!value) {

          return { ...row, absent: true, participation: false, homework: false, quizScore: null };

        }

        return { ...row, absent: false, participation: true, homework: true, quizScore: null };

      }

      return { ...row, [field]: value };

    }));

  }, []);



  const handleLectureChange = (event) => {

    if (!confirmDiscard()) return;

    const nextLectureId = event.target.value;
    const nextLecture = lectures.find((lecture) => normalizeId(lecture) === nextLectureId);
    selectedLectureIdRef.current = nextLectureId;
    setSelectedLectureId(nextLectureId);
    setSelectedDate((date) => dateForLectureInWeek(date, nextLecture));

  };



  const handleDateChange = (event) => {

    if (!confirmDiscard()) return;

    setSelectedDate(event.target.value);

  };



  const handleSave = async () => {

    if (!isMongoId(selectedLectureId) || !selectedDate || !rows.length) return;
    const scheduledDay = lectureWeekday(selectedLecture);
    if (!selectedLecture?.isCover && scheduledDay !== null && dateWeekday(selectedDate) !== scheduledDay) {
      toast.error("تاريخ المتابعة لا يطابق يوم الحصة في الجدول الدراسي");
      return;
    }

    if (rows.some((r) => r.quizScore !== null && r.quizScore !== "" && !r.absent) && !(Number(quizMaxScore) > 0)) {
      toast.error("حدّد الدرجة العظمى للاختبار"); return;
    }
    if (rows.some((r) => r.quizScore !== null && !r.absent && (r.quizScore < 0 || r.quizScore > Number(quizMaxScore)))) {
      toast.error("درجة الاختبار يجب أن تكون بين 0 والدرجة العظمى"); return;
    }
    setSaving(true);

    try {

      const response = await saveDailyTrackingBulk({

        lectureId: selectedLectureId,

        date: selectedDate,

        quizMaxScore: quizMaxScore === "" ? null : Number(quizMaxScore),
        records: rows.map((row) => ({

          studentId: row.studentId,

          absent: !row.onLeave && row.absent === true,

          participation: row.onLeave ? false : row.participation,

          homework: row.onLeave ? false : row.homework,

          quizScore: row.onLeave || row.absent === true ? null : row.quizScore,

        })),

      });

      if (isFailedResponse(response)) throw new Error(getErrorMessage(response, "تعذر حفظ سجل المتابعة"));



      const body = response?.data ?? response;
      const data = body?.data ?? body;
      const attendance = data?.attendance ?? body?.attendance;
      const onLeave = data?.onLeave ?? body?.onLeave ?? response?.onLeave ?? attendance?.onLeave;
      if (Array.isArray(onLeave) && onLeave.length > 0) {
        toast.info(`لم يُسجَّل غياب لـ ${toArabicDigits(onLeave.length)} طالب مستأذن`);
      }

      const failed = Number(attendance?.failed ?? 0);

      if (failed > 0) {

        toast.warning(`تم حفظ المتابعة، وتعذّر تسجيل غياب (${failed}) من الطالبات. أعيدي المحاولة.`);

        setSheet((current) => current ? { ...current, trackingRecorded: true } : current);

        return;

      }



      initialRowsRef.current = serializeRows(rows);
      initialQuizMaxRef.current = String(quizMaxScore);

      setSheet((current) => current ? { ...current, trackingRecorded: true } : current);

      toast.success(response?.message || "تم حفظ سجل المتابعة");

    } catch (requestError) {

      toast.error(requestError?.message || "حدث خطأ أثناء حفظ المتابعة");

    } finally {

      setSaving(false);

    }

  };



  const loading = loadingLectures || loadingSheet;



  return (

    <Box dir="rtl" sx={{ minHeight: "100vh", py: { xs: 1.5, md: 2.2 }, color: "#122F4D" }}>

      <Box sx={{ width: "min(1480px, calc(100% - 24px))", mx: "auto" }}>

        <Paper elevation={0} sx={{ p: { xs: 1.7, md: 2.4 }, borderRadius: "24px", color: "white", background: "linear-gradient(120deg, #173B5E 0%, #244F78 55%, #2C5C87 100%)", boxShadow: "0 18px 45px rgba(18,47,77,.18)" }}>

          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", md: "center" }} gap={1.5}>

            <Stack direction="row" alignItems="center" spacing={1.4}>

              <Box sx={{ width: 54, height: 54, p: .7, display: "grid", placeItems: "center", bgcolor: "#fff", borderRadius: "14px" }}>

                <Box component="img" src={nasaqLogo} alt="نسق" sx={{ width: "100%", height: "100%", objectFit: "contain" }} />

              </Box>

              <Box>

                <Chip label={isCoverAdmin ? "بوابة الإدارة" : "بوابة المعلم"} size="small" sx={{ mb: .7, height: 25, color: "#F2D792", bgcolor: "rgba(242,215,146,.12)", fontSize: "9px", fontWeight: 800 }} />

                <Typography sx={{ fontSize: { xs: "22px", md: "28px" }, fontWeight: 900 }}>المتابعة اليومية</Typography>

                <Typography sx={{ mt: .35, color: "rgba(255,255,255,.72)", fontSize: "10px" }}>

                  الحضور والمشاركة وحلّ الواجب والاختبار القصير في حفظ واحد — لا تؤثر في الدرجات.

                </Typography>

              </Box>

            </Stack>

            <Stack direction="row" gap={.8}>

              {!isCoverAdmin && (

                <Button variant="outlined" startIcon={<AssessmentRounded />} onClick={() => confirmDiscard() && navigate("/teacher/daily-tracking")} sx={{ color: "#fff", borderColor: "rgba(255,255,255,.3)", borderRadius: "12px", fontSize: "10px", fontWeight: 800 }}>

                  التقرير الشهري

                </Button>

              )}

              <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={() => confirmDiscard() && navigate(isCoverAdmin ? "/school/my-cover" : "/teacher/dashboard")} sx={{ color: "#fff", borderColor: "rgba(255,255,255,.3)", borderRadius: "12px", fontSize: "10px", fontWeight: 800 }}>

                {isCoverAdmin ? "حصص الاحتياط" : "لوحة التحكم"}

              </Button>

              <Tooltip title="تحديث الكشف">

                <span>

                  <IconButton disabled={loadingSheet || !selectedLectureId} onClick={() => { if (confirmDiscard()) loadSheet({ silent: true }); }} sx={{ color: "#fff", border: "1px solid rgba(255,255,255,.25)", borderRadius: "12px" }}>

                    {loadingSheet ? <CircularProgress size={18} color="inherit" /> : <RefreshRounded />}

                  </IconButton>

                </span>

              </Tooltip>

            </Stack>

          </Stack>

        </Paper>



        <Paper elevation={0} sx={{ mt: 1.25, p: 1.3, border: "1px solid rgba(36,74,112,.08)", borderRadius: "17px", bgcolor: "#fff" }}>

          <Stack direction={{ xs: "column", lg: "row" }} gap={1}>

            <TextField select label="الحصة" size="small" value={selectedLectureId} onChange={handleLectureChange} disabled={loadingLectures || !lectures.length} sx={{ minWidth: { xs: "100%", lg: 360 } }}>

              {lectures.map((lecture) => (

                <MenuItem key={normalizeId(lecture)} value={normalizeId(lecture)}>{getLectureLabel(lecture)}</MenuItem>

              ))}

            </TextField>

            <TextField type="date" label="التاريخ" size="small" value={selectedDate} onChange={handleDateChange} InputLabelProps={{ shrink: true }} sx={{ minWidth: 210 }} />

            <TextField size="small" fullWidth placeholder="ابحث باسم الطالب" value={search} onChange={(event) => setSearch(event.target.value)} />

          </Stack>

        </Paper>



        {sheet?.registerLocked && <Alert severity="info" sx={{ mt: 1 }}>اعتُمد السجل السنوي لهذه المادة؛ لا يمكن تعديل المتابعة</Alert>}
        {/* الواجب المطلوب في هذه الحصة: عمود «الواجب» يرصد حلّه. */}
        {sheet?.homeworkDue?.length > 0 && (
          <Alert severity="warning" icon={false} sx={{ mt: 1, borderRadius: "12px" }}>
            <Typography sx={{ fontSize: "11px", fontWeight: 900, mb: 0.4 }}>
              {sheet.homeworkDue.length > 1 ? "الواجبات المطلوبة اليوم" : "الواجب المطلوب اليوم"} — رصد حلّه في عمود «الواجب»
            </Typography>
            {sheet.homeworkDue.map((hw) => (
              <Typography key={hw._id} sx={{ fontSize: "11px" }}>
                • {hw.title}{hw.lessonTitle ? ` (درس: ${hw.lessonTitle})` : ""}{" "}
                <Box component="span" onClick={() => navigate(`/teacher/homework-submissions/${hw._id}`)}
                  sx={{ color: colorTokens.navy, fontWeight: 900, cursor: "pointer", textDecoration: "underline" }}>
                  عرض تسليمات الطلاب
                </Box>
              </Typography>
            ))}
          </Alert>
        )}
        {rows.length > 0 && <TextField type="number" size="small" label="الدرجة العظمى للاختبار" value={quizMaxScore}
          onChange={(e) => setQuizMaxScore(e.target.value)} disabled={sheet?.registerLocked || saving}
          inputProps={{ min: 1, step: "any" }} InputLabelProps={{ shrink: true }} sx={{ mt: 2, width: 240 }} />}
        {error && <Alert severity="warning" sx={{ mt: 1.1, borderRadius: "13px", fontSize: "10px" }}>{error}</Alert>}



        {!loading && selectedLecture && (

          <Box sx={{ mt: 1.15, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3,1fr)" }, gap: 1 }}>

            <Paper elevation={0} sx={{ p: 1.3, borderRadius: "15px", border: "1px solid rgba(36,74,112,.08)" }}><Typography sx={{ color: "#8B96A3", fontSize: "9px" }}>الحصة</Typography><Typography sx={{ fontWeight: 900, fontSize: "12px" }}>{getLectureLabel(selectedLecture)}</Typography></Paper>

            <Paper elevation={0} sx={{ p: 1.3, borderRadius: "15px", border: "1px solid rgba(36,74,112,.08)" }}><Typography sx={{ color: "#8B96A3", fontSize: "9px" }}>الحضور</Typography><Typography sx={{ fontWeight: 900, fontSize: "12px", color: "#25865A" }}>{counts.present} من {counts.total} حاضرة</Typography></Paper>

            <Paper elevation={0} sx={{ p: 1.3, borderRadius: "15px", border: "1px solid rgba(36,74,112,.08)" }}><Typography sx={{ color: "#8B96A3", fontSize: "9px" }}>حالة المتابعة</Typography><Typography sx={{ fontWeight: 900, fontSize: "12px", color: sheet?.trackingRecorded ? "#25865A" : "#B9821D" }}>{sheet?.trackingRecorded ? "تم الحفظ" : "لم تُحفظ بعد"}</Typography></Paper>

          </Box>

        )}



        {loading ? (

          <Box sx={{ minHeight: 300, display: "grid", placeItems: "center" }}><Stack alignItems="center" spacing={1}><CircularProgress size={30} /><Typography sx={{ fontSize: "10px", color: "#8B96A3" }}>جاري تحميل كشف المتابعة...</Typography></Stack></Box>

        ) : !lectures.length ? (

          <Box sx={{ minHeight: 300, display: "grid", placeItems: "center", textAlign: "center" }}><Stack alignItems="center" spacing={1}><SchoolRounded sx={{ fontSize: 44, color: "#B9821D" }} /><Typography sx={{ fontWeight: 900 }}>{isCoverAdmin ? "لا توجد حصص احتياط مكلّف بها في هذا اليوم" : "لا توجد حصص مرتبطة بحسابك"}</Typography></Stack></Box>

        ) : !rows.length ? (

          <Box sx={{ minHeight: 300, display: "grid", placeItems: "center", textAlign: "center" }}><Stack alignItems="center" spacing={1}><GroupsRounded sx={{ fontSize: 44, color: "#214E78" }} /><Typography sx={{ fontWeight: 900 }}>لا يوجد طلاب في كشف هذه الحصة</Typography></Stack></Box>

        ) : (

          <>





            <Box sx={{ mt: 1.1, overflowX: "auto", pb: .4 }}>

              <Box sx={{ minWidth: { xs: 470, md: 720 } }}>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(150px,1fr) repeat(4,58px)", md: "minmax(260px,1fr) repeat(4,110px)" }, px: .4, mb: .65, alignItems: "end" }}>

                  <Typography sx={{ px: 1, fontSize: "9px", color: "#7B8794", fontWeight: 900 }}>الطالبة</Typography>

                  <Typography align="center" sx={{ fontSize: "9px", fontWeight: 900 }}>الحضور</Typography>

                  <Typography align="center" sx={{ fontSize: "9px", fontWeight: 900 }}>المشاركة</Typography>

                  <Box><Typography align="center" sx={{ fontSize: "9px", fontWeight: 900 }}>الواجب</Typography><Typography align="center" sx={{ fontSize: "7px", color: "#9AA6B2" }}>رصد يومي</Typography></Box>

                  <Typography align="center" sx={{ fontSize: "9px", fontWeight: 900 }}>اختبار قصير</Typography>

                </Box>

                <Stack spacing={.65}>

                  {filteredRows.map((row) => <TrackingRow key={row.studentId} row={row} index={rows.findIndex((item) => item.studentId === row.studentId)} disabled={saving || sheet?.registerLocked} quizMaxScore={quizMaxScore} onChange={updateRow} />)}

                </Stack>

              </Box>

            </Box>



            <Paper elevation={0} sx={{ position: "sticky", bottom: 10, mt: 1.2, p: 1.25, display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" }, gap: 1, border: hasChanges ? "1px solid rgba(211,164,79,.32)" : "1px solid rgba(36,74,112,.1)", borderRadius: "16px", bgcolor: hasChanges ? "rgba(242,215,146,.15)" : "#fff", boxShadow: "0 10px 28px rgba(18,47,77,.10)" }}>

              <Box>

                <Typography sx={{ fontSize: "11px", fontWeight: 900 }}>{hasChanges ? "لديك تغييرات غير محفوظة" : sheet?.trackingRecorded ? "تم حفظ المتابعة" : "الكشف جاهز للرصد"}</Typography>

                <Typography sx={{ mt: .2, color: "#8B96A3", fontSize: "8.8px" }}>{counts.present} حاضرة • {counts.absent} غائبة • {formatDisplayDate(selectedDate)}</Typography>

              </Box>

              <Button variant="contained" disabled={saving || !rows.length || sheet?.registerLocked} onClick={handleSave} startIcon={saving ? <CircularProgress size={15} color="inherit" /> : <SaveRounded />} sx={{ minHeight: 42, px: 2.4, borderRadius: "12px", bgcolor: "#F2D792", color: "#122F4D", boxShadow: "none", fontSize: "10px", fontWeight: 900, "&:hover": { bgcolor: "#E8C96F", boxShadow: "none" } }}>

                حفظ المتابعة

              </Button>

            </Paper>

          </>

        )}

      </Box>

    </Box>

  );

};



export default TeacherAttendance;
