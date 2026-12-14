import usePermissions from "@/utils/hooks/usePermissions";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, IconButton, Paper, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import { ContentCopyRounded, DeleteOutlineRounded, LaptopChromebookRounded, LinkRounded, SaveRounded } from "@mui/icons-material";
import { toast } from "react-toastify";
import Container from "@/components/Container/Container";
import {
  createRemoteDay, deleteRemoteDay, fetchRemoteDayPlan, fetchRemoteDays, fetchTeacherLinks, setTeacherLink,
} from "@/APIs/school/remoteLearning";
import { fetchStages } from "@/APIs/school/stages";
import { colorTokens } from "../../../utils/theme/colorTokens.js";

/*
 * التعليم عن بُعد — صفحة الإدارة.
 *
 * تحدد الإدارة أيام الدراسة عن بُعد (للمدرسة كلها أو لمراحل محددة)، فيُشعَر
 * الطلاب والمعلمون، وتظهر لكل طالب حصص يومه مع زر «انضم للحصة». رابط كل حصة
 * هو الرابط الثابت للمعلم (Teams أو Zoom أو Meet) ما لم يضع المعلم رابطًا خاصًا
 * بالحصة. في تلك الأيام يستطيع المعلم تسجيل حضوره من خارج المدرسة.
 */
const today = () => new Date().toLocaleDateString("en-CA");
const fmt = (d) => {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  } catch {
    return d;
  }
};
const card = { p: 2, mt: 1.25, borderRadius: "18px", border: "1px solid rgba(36,74,112,.09)", bgcolor: "white" };

export default function RemoteLearningAdmin() {
  const permissions = usePermissions("lectures");
  const [days, setDays] = useState([]);
  const [stages, setStages] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState({ startDate: today(), endDate: today(), stageIds: [], note: "" });
  const [links, setLinks] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [planDate, setPlanDate] = useState(today());
  const [plan, setPlan] = useState(null);

  const loadPlan = async (date = planDate) => {
    const r = await fetchRemoteDayPlan(date);
    setPlan(r?.status ? r.data : null);
  };
  useEffect(() => {
    loadPlan(planDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planDate]);

  // نص جاهز لمجموعة الفصل على واتساب: الطلاب الذين يستخدمون التطبيق فقط لا يرون البطاقة بعد.
  const copyClass = async (c) => {
    const lines = [`📚 حصص ${c.className} عن بُعد — ${fmt(plan.date)}`, ""];
    c.lessons.forEach((l) => {
      lines.push(`الحصة ${l.slot}: ${l.subjectName}${l.teacherName ? ` — ${l.teacherName}` : ""}`);
      lines.push(l.joinUrl || "(الرابط يُرسل لاحقًا)");
      lines.push("");
    });
    try {
      await navigator.clipboard.writeText(lines.join("\n").trim());
      toast.success(`تم نسخ حصص ${c.className}`);
    } catch {
      toast.error("تعذر النسخ");
    }
  };

  const load = useCallback(async () => {
    const [d, s, t] = await Promise.all([fetchRemoteDays(), permissions.add ? fetchStages() : null, fetchTeacherLinks()]);
    setDays(Array.isArray(d?.data) ? d.data : []);
    const st = s?.data?.items || s?.data || [];
    setStages(Array.isArray(st) ? st : []);
    const tl = Array.isArray(t?.data) ? t.data : [];
    setTeachers(tl);
    setLinks(Object.fromEntries(tl.map((x) => [x._id, x.meetingUrl || ""])));
    setLoading(false);
  }, [permissions.add]);
  useEffect(() => {
    load();
  }, [load]);

  const missing = useMemo(() => teachers.filter((t) => !t.meetingUrl).length, [teachers]);

  const toggleStage = (id) =>
    setForm((f) => ({ ...f, stageIds: f.stageIds.includes(id) ? f.stageIds.filter((x) => x !== id) : [...f.stageIds, id] }));

  const addDays = async () => {
    if (!permissions.add) return;
    if (!form.startDate) return toast.error("اختر تاريخ البداية");
    const scope = form.stageIds.length ? stages.filter((s) => form.stageIds.includes(String(s._id))).map((s) => s.name).join("، ") : "المدرسة كلها";
    if (!window.confirm(`التعليم عن بُعد من ${fmt(form.startDate)} إلى ${fmt(form.endDate || form.startDate)} — ${scope}؟ سيُرسل إشعار للطلاب والمعلمين.`)) return;
    setBusy(true);
    const r = await createRemoteDay({ ...form, endDate: form.endDate || form.startDate, note: form.note.trim() || undefined });
    setBusy(false);
    if (!r?.status) return toast.error(r?.message || "تعذر الحفظ");
    toast.success(r.message);
    load();
    loadPlan();
  };

  const removeDay = async (d) => {
    if (!permissions.delete) return;
    if (!window.confirm(`إلغاء التعليم عن بُعد (${fmt(d.startDate)}${d.endDate !== d.startDate ? ` – ${fmt(d.endDate)}` : ""})؟`)) return;
    const r = await deleteRemoteDay(d._id);
    if (r?.status) { toast.success(r.message); load(); } else toast.error(r?.message || "تعذر الإلغاء");
  };

  const saveLink = async (t) => {
    if (!permissions.edit) return;
    const value = (links[t._id] || "").trim();
    if (value && !/^https:\/\/\S{8,}$/.test(value)) return toast.error("الرابط يجب أن يبدأ بـ https://");
    const r = await setTeacherLink(t._id, value);
    if (r?.status) { toast.success(r.message); setTeachers((p) => p.map((x) => (x._id === t._id ? { ...x, meetingUrl: value } : x))); loadPlan(); }
    else toast.error(r?.message || "تعذر الحفظ");
  };

  if (loading) return <Container><Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack></Container>;

  return (
    <Container>
      <Box dir="rtl" sx={{ pb: 4 }}>
        <Paper elevation={0} sx={{ ...card, mt: 0 }}>
          <Stack direction="row" alignItems="center" gap={1}>
            <Box sx={{ width: 42, height: 42, display: "grid", placeItems: "center", borderRadius: "13px", bgcolor: "#EDF6FF", color: colorTokens.navy }}><LaptopChromebookRounded /></Box>
            <Box>
              <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#122F4D" }}>التعليم عن بُعد</Typography>
              <Typography sx={{ fontSize: 11, color: "#83909D" }}>
                حدد أيام الدراسة عن بُعد، فيرى كل طالب حصص يومه مع زر «انضم للحصة»، ويسجّل المعلمون حضورهم من خارج المدرسة.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={card}>
          <Typography sx={{ fontSize: 15, fontWeight: 900, mb: 1.25 }}>{permissions.add ? "تحديد أيام التعليم عن بُعد" : "أيام التعليم عن بُعد"}</Typography>
          {permissions.add && (
            <>
              <Stack direction={{ xs: "column", md: "row" }} gap={1.25}>
                <TextField size="small" type="date" label="من" InputLabelProps={{ shrink: true }} value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate }))} />
                <TextField size="small" type="date" label="إلى" InputLabelProps={{ shrink: true }} value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
                <TextField size="small" label="ملاحظة (اختياري)" placeholder="بسبب الأحوال الجوية" value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} sx={{ flex: 1 }} />
              </Stack>
              <Typography sx={{ mt: 1.25, fontSize: 12, fontWeight: 800 }}>المراحل</Typography>
              <Stack direction="row" flexWrap="wrap" gap={0.5}>
                <FormControlLabel control={<Checkbox checked={!form.stageIds.length} onChange={() => setForm((f) => ({ ...f, stageIds: [] }))} />} label="المدرسة كلها" />
                {stages.map((s) => (
                  <FormControlLabel key={s._id} control={<Checkbox checked={form.stageIds.includes(String(s._id))} onChange={() => toggleStage(String(s._id))} />} label={s.name} />
                ))}
              </Stack>
              <Button variant="contained" onClick={addDays} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SaveRounded />}
                sx={{ mt: 1, borderRadius: "11px", fontWeight: 800 }}>
                حفظ وإشعار الطلاب والمعلمين
              </Button>
            </>
          )}

          {days.length > 0 && (
            <Stack gap={0.75} sx={{ mt: 2 }}>
              {days.map((d) => {
                const past = d.endDate < today();
                return (
                  <Stack key={d._id} direction="row" alignItems="center" justifyContent="space-between" gap={1}
                    sx={{ p: 1, borderRadius: "12px", border: "1px solid rgba(36,74,112,.08)", opacity: past ? 0.55 : 1 }}>
                    <Box>
                      <Typography sx={{ fontSize: 13, fontWeight: 800 }}>
                        {fmt(d.startDate)}{d.endDate !== d.startDate ? ` ← ${fmt(d.endDate)}` : ""}
                      </Typography>
                      <Typography sx={{ fontSize: 11, color: "#83909D" }}>
                        {d.stageNames?.length ? d.stageNames.join("، ") : "المدرسة كلها"}{d.note ? ` · ${d.note}` : ""}
                      </Typography>
                    </Box>
                    <Stack direction="row" alignItems="center" gap={0.5}>
                      {past && <Chip size="small" label="انتهى" />}
                      {permissions.delete && <Tooltip title="إلغاء"><IconButton color="error" onClick={() => removeDay(d)}><DeleteOutlineRounded /></IconButton></Tooltip>}
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          )}
        </Paper>

        <Paper elevation={0} sx={card}>
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" gap={1} sx={{ mb: 1 }}>
            <Typography sx={{ fontSize: 15, fontWeight: 900 }}>حصص اليوم لكل فصل</Typography>
            <TextField size="small" type="date" label="اليوم" InputLabelProps={{ shrink: true }} value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
          </Stack>
          {!plan?.remote ? (
            <Typography sx={{ fontSize: 12, color: "#83909D" }}>هذا اليوم ليس يوم تعليم عن بُعد.</Typography>
          ) : (
            <>
              {plan.missingLinks > 0 ? (
                <Alert severity="warning" sx={{ mb: 1.25, borderRadius: "12px" }}>
                  {plan.missingLinks} حصة بدون رابط — أضف روابط المعلمين في القسم التالي قبل بدء اليوم.
                </Alert>
              ) : (
                <Alert severity="success" sx={{ mb: 1.25, borderRadius: "12px" }}>كل الحصص لها روابط.</Alert>
              )}
              <Typography sx={{ fontSize: 11, color: "#83909D", mb: 1 }}>
                زر «نسخ للواتساب» ينسخ حصص الفصل وروابطها لإرسالها في مجموعة الفصل، لأن تطبيق الجوال لا يعرض بطاقة «انضم للحصة» بعد.
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1 }}>
                {plan.classes.map((c) => (
                  <Box key={c.classId} sx={{ p: 1.25, borderRadius: "12px", border: "1px solid rgba(36,74,112,.08)" }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 900 }}>{c.className}</Typography>
                      <Button size="small" startIcon={<ContentCopyRounded />} onClick={() => copyClass(c)} sx={{ fontWeight: 800 }}>نسخ للواتساب</Button>
                    </Stack>
                    {c.lessons.map((l) => (
                      <Stack key={l.lectureId} direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 0.25 }}>
                        <Typography sx={{ fontSize: 12 }}>الحصة {l.slot} · {l.subjectName} — {l.teacherName}</Typography>
                        {l.joinUrl ? <Chip size="small" color="success" variant="outlined" label="رابط" component="a" href={l.joinUrl} target="_blank" clickable />
                          : <Chip size="small" color={l.isActivity ? "default" : "warning"} label="بدون رابط" />}
                      </Stack>
                    ))}
                  </Box>
                ))}
              </Box>
            </>
          )}
        </Paper>

        <Paper elevation={0} sx={card}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography sx={{ fontSize: 15, fontWeight: 900 }}>روابط حصص المعلمين</Typography>
            {missing > 0 && <Chip size="small" color="warning" label={`${missing} معلم بدون رابط`} />}
          </Stack>
          <Alert severity="info" sx={{ mb: 1.25, borderRadius: "12px", fontSize: 12 }}>
            لكل معلم رابط اجتماع ثابت (Teams أو Zoom أو Google Meet) يُستخدم لكل حصصه في أيام التعليم عن بُعد. يستطيع المعلم إضافته بنفسه من لوحته.
            في Teams: فعّلوا دخول الضيوف أو ألغوا «غرفة الانتظار» حتى يدخل الطلاب دون حسابات Microsoft.
          </Alert>
          <Stack gap={0.75}>
            {teachers.map((t) => (
              <Stack key={t._id} direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} gap={1}
                sx={{ p: 1, borderRadius: "12px", border: "1px solid rgba(36,74,112,.06)" }}>
                <Typography sx={{ fontSize: 13, fontWeight: 800, minWidth: 200 }}>{t.name}</Typography>
                {permissions.edit ? (
                  <TextField size="small" fullWidth placeholder="https://teams.microsoft.com/l/meetup-join/..." value={links[t._id] ?? ""}
                    onChange={(e) => setLinks((p) => ({ ...p, [t._id]: e.target.value }))} inputProps={{ dir: "ltr" }} />
                ) : (
                  <Typography
                    dir={t.meetingUrl ? "ltr" : "rtl"}
                    sx={{
                      flex: 1,
                      fontSize: 12.5,
                      color: t.meetingUrl ? "text.primary" : "text.secondary",
                      textAlign: t.meetingUrl ? "left" : "right",
                      wordBreak: "break-all",
                    }}
                  >
                    {t.meetingUrl || "بدون رابط"}
                  </Typography>
                )}
                <Stack direction="row" gap={0.5}>
                  {t.meetingUrl && <Tooltip title="فتح الرابط"><IconButton component="a" href={t.meetingUrl} target="_blank" rel="noopener noreferrer"><LinkRounded /></IconButton></Tooltip>}
                  {permissions.edit && <Button size="small" variant="outlined" onClick={() => saveLink(t)} disabled={(links[t._id] ?? "") === (t.meetingUrl || "")}
                    sx={{ borderRadius: "10px", fontWeight: 800, whiteSpace: "nowrap" }}>حفظ</Button>}
                </Stack>
              </Stack>
            ))}
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
}
