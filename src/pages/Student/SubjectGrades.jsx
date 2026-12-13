import { useEffect, useState } from "react";
import { getMyGradeRegisterRaw } from "@/APIs/school/gradeRegister";
import useGradingSystem from "@/utils/hooks/useGradingSystem";
import { useMemo } from "react";

import {
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  ArrowForwardRounded,
  AssignmentRounded,
  BarChartRounded,
  EmojiEventsRounded,
  FactCheckRounded,
  MenuBookRounded,
  QuizRounded,
  SchoolRounded,
  TrendingUpRounded,
} from "@mui/icons-material";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import Container from "@/components/Container/Container";
import SUBJECT_PALETTES from "@/utils/constants/SubjectPalettes";

import {
  useGradesCriteria,
  useStudentSubjects,
} from "@/utils/hooks/apis/student/useStudent";
import { colorTokens } from "../../utils/theme/colorTokens.js";

const subjectFallback = {
  subjectName: "مادة دراسية",
  subjectCode: "",
  teacherName: "غير محدد",
  termLabel: "الفصل الدراسي",
};

const sectionConfigs = [
  {
    key: "final",
    label: "الاختبار النهائي",
    helperText: "الدرجة النهائية المعتمدة في المادة",
    entryLabel: "النتيجة النهائية",
    Icon: EmojiEventsRounded,
    color: colorTokens.blue,
    background: colorTokens.blueLight,
    border: "#d7e8fa",
  },
  {
    key: "activities",
    label: "الأنشطة",
    helperText: "الحضور والمشاركة والتفاعل",
    entryLabel: "النشاط الصفي",
    Icon: FactCheckRounded,
    color: colorTokens.pink,
    background: colorTokens.pinkLight,
    border: "#f1dce4",
  },
  {
    key: "assignments",
    label: "الواجبات",
    helperText: "متابعة أداء الطالب في الواجبات",
    entryLabel: "واجب",
    Icon: AssignmentRounded,
    color: colorTokens.orange,
    background: colorTokens.orangeLight,
    border: "#f3dfc4",
  },
  {
    key: "quizzes",
    label: "الاختبارات القصيرة",
    helperText: "نتائج التقييمات القصيرة",
    entryLabel: "اختبار قصير",
    Icon: QuizRounded,
    color: colorTokens.green,
    background: colorTokens.greenLight,
    border: "#d5ecdf",
  },
  {
    key: "projects",
    label: "المشاريع",
    helperText: "مستوى الإنجاز في المشاريع",
    entryLabel: "مشروع",
    Icon: BarChartRounded,
    color: colorTokens.purple,
    background: colorTokens.purpleLight,
    border: "#e3dcf8",
  },
];

const getPercentage = (grade, max) => {
  if (!max) return 0;
  return Math.min(100, Math.max(0, Math.round((grade / max) * 100)));
};

const getTeacherName = (grades, selectedSubject) => {
  const teacher =
    grades?.teacher ||
    grades?.teacherId ||
    selectedSubject?.teacher ||
    selectedSubject?.teacherId ||
    selectedSubject?.subjectOfferingId?.teacher ||
    selectedSubject?.subjectOfferingId?.teacherId;

  if (!teacher) return subjectFallback.teacherName;
  if (typeof teacher === "string") return teacher;

  return (
    teacher?.name ||
    teacher?.fullName ||
    [teacher?.firstName, teacher?.fatherName, teacher?.familyName]
      .filter(Boolean)
      .join(" ") ||
    subjectFallback.teacherName
  );
};

const getSubjectName = (grades, selectedSubject) =>
  grades?.subject?.subjectName ||
  grades?.subject?.name ||
  selectedSubject?.subjectName ||
  selectedSubject?.name ||
  selectedSubject?.subjectId?.subjectName ||
  selectedSubject?.subjectId?.name ||
  selectedSubject?.subjectOfferingId?.subjectId?.subjectName ||
  selectedSubject?.subjectOfferingId?.subjectId?.name ||
  subjectFallback.subjectName;

const getSubjectCode = (grades, selectedSubject) =>
  grades?.subject?.subjectCode ||
  grades?.subject?.code ||
  selectedSubject?.subjectCode ||
  selectedSubject?.code ||
  selectedSubject?.subjectId?.subjectCode ||
  selectedSubject?.subjectId?.code ||
  selectedSubject?.subjectOfferingId?.subjectId?.subjectCode ||
  selectedSubject?.subjectOfferingId?.subjectId?.code ||
  subjectFallback.subjectCode;

const getTermLabel = (grades, selectedSubject) => {
  const term =
    grades?.term ||
    grades?.termId ||
    selectedSubject?.term ||
    selectedSubject?.termId ||
    selectedSubject?.subjectOfferingId?.term ||
    selectedSubject?.subjectOfferingId?.termId;

  if (typeof term === "string") {
    return grades?.academicYear || subjectFallback.termLabel;
  }

  return term?.name || term?.label || grades?.academicYear || subjectFallback.termLabel;
};

const SubjectGrades = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const gradingSystem = useGradingSystem();
  const [register, setRegister] = useState(null);
  const [registerError, setRegisterError] = useState("");
  useEffect(() => { if (gradingSystem !== "ministry") return; let active = true;
    getMyGradeRegisterRaw().then(({data})=>{if(active) setRegister(data?.data ?? data);}).catch(error=>{if(active) setRegisterError(error?.response?.data?.message || "تعذر تحميل السجل السنوي");});
    return ()=>{active=false;};
  }, [gradingSystem]);

  const { subjects } = useStudentSubjects();
  const { grades } = useGradesCriteria({ subjectId: id });
  const gradesData = grades?.grades || null;

  const subjectsList = useMemo(
    () => (Array.isArray(subjects) ? subjects : []),
    [subjects]
  );

  const selectedSubject = useMemo(
    () =>
      subjectsList.find(
        (subject) =>
          String(
            subject?._id ||
              subject?.id ||
              subject?.subjectOfferingId?._id ||
              subject?.subjectOfferingId?.id ||
              ""
          ) === String(id)
      ),
    [subjectsList, id]
  );

  const subjectIndex = useMemo(
    () =>
      subjectsList.findIndex(
        (subject) =>
          String(
            subject?._id ||
              subject?.id ||
              subject?.subjectOfferingId?._id ||
              subject?.subjectOfferingId?.id ||
              ""
          ) === String(id)
      ),
    [subjectsList, id]
  );

  const palette =
    subjectIndex >= 0
      ? SUBJECT_PALETTES[subjectIndex % SUBJECT_PALETTES.length]
      : SUBJECT_PALETTES[0];

  const subjectDetails = {
    subjectName: getSubjectName(grades, selectedSubject),
    subjectCode: getSubjectCode(grades, selectedSubject),
    teacherName: getTeacherName(grades, selectedSubject),
    termLabel: getTermLabel(grades, selectedSubject),
  };

  const sectionSummaries = useMemo(() => {
    return sectionConfigs.map((section) => {
      const rawValue = gradesData?.[section.key];
      const fallbackValue =
        section.key === "final" || section.key === "activities"
          ? { grade: 0, total: 0 }
          : [];

      const resolvedValue = rawValue ?? fallbackValue;
      const rawEntries = Array.isArray(resolvedValue)
        ? resolvedValue
        : [resolvedValue];

      const entries = rawEntries.map((entry, index) => {
        const hasGrade =
          entry?.grade !== null &&
          entry?.grade !== undefined &&
          entry?.grade !== "";

        const numericGrade = Number(entry?.grade);
        const grade =
          hasGrade && Number.isFinite(numericGrade)
            ? numericGrade
            : 0;

        const max = Number(entry?.total ?? entry?.max) || 0;

        return {
          grade,
          max,
          hasGrade,
          title: Array.isArray(resolvedValue)
            ? `${section.entryLabel} ${entry?.number || index + 1}`
            : section.entryLabel,
          percentage: hasGrade
            ? getPercentage(grade, max)
            : null,
        };
      });

      const totals = entries.reduce(
        (summary, entry) => ({
          grade: summary.grade + entry.grade,
          max: summary.max + entry.max,
        }),
        { grade: 0, max: 0 }
      );

      return {
        ...section,
        entries,
        totalGrade: totals.grade,
        totalMax: totals.max,
        percentage: getPercentage(totals.grade, totals.max),
        hasBackendValue: rawValue !== undefined,
      };
    });
  }, [gradesData]);

  const overallSummary = useMemo(() => {
    return sectionSummaries.reduce(
      (summary, section) => ({
        grade: summary.grade + section.totalGrade,
        max: summary.max + section.totalMax,
        items: summary.items + section.entries.length,
      }),
      { grade: 0, max: 0, items: 0 }
    );
  }, [sectionSummaries]);

  const overallPercentage = getPercentage(
    overallSummary.grade,
    overallSummary.max
  );

  const visibleSections = useMemo(() => {
    const actual = sectionSummaries.filter(
      (section) =>
        section.hasBackendValue ||
        section.totalMax > 0 ||
        section.totalGrade > 0
    );

    return actual.length
      ? actual
      : sectionSummaries.filter((section) => section.entries.length > 0);
  }, [sectionSummaries]);

  if (gradingSystem === "ministry") {
    const record = (register?.subjects || []).find(subject => String(subject.subjectOfferingId) === String(id) || String(subject.subjectId) === String(id));
    const fmt = (number) => number === null || number === undefined ? "—" : Number(number).toLocaleString("ar-SA", { maximumFractionDigits: 2 });
    const approved = record?.status === "approved";
    const isFinal = record?.assessmentType === "final_exam";
    const performanceMax = record?.maxScores?.performance ?? 40;
    const writtenMax = record?.maxScores?.written ?? (isFinal ? 20 : 60);
    const finalMax = record?.maxScores?.final ?? 40;
    const scoreCards = record ? [
      { label: "المهام والمشاركة", score: record.performance, max: performanceMax, icon: <FactCheckRounded />, color: colorTokens.blue, tint: colorTokens.blueLight },
      { label: "التقييم التحريري", score: record.written, max: writtenMax, icon: <AssignmentRounded />, color: colorTokens.purple, tint: colorTokens.purpleLight },
      ...(isFinal ? [{ label: "اختبار نهاية الفترة", score: record.final, max: finalMax, icon: <QuizRounded />, color: colorTokens.orange, tint: colorTokens.orangeLight }] : []),
    ] : [];
    const scorePercent = approved && record?.total != null ? getPercentage(Number(record.total), 100) : 0;
    return (
      <Container noSidebar={true}>
        <Box dir="rtl" sx={{ width: "100%", maxWidth: 1040, mx: "auto", px: { xs: 1.5, sm: 2.5 }, py: { xs: 2, md: 3 } }}>
          <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2.2 }}>
            <IconButton aria-label="العودة إلى المواد" onClick={() => navigate("/student-dashboard/subjects")} sx={{ border: "1px solid #dce5ee", bgcolor: "white", borderRadius: "12px", color: colorTokens.navy }}><ArrowForwardRounded /></IconButton>
            <Box>
              <Typography component="h1" sx={{ fontWeight: 900, color: colorTokens.navyDeep, fontSize: { xs: 21, sm: 25 }, lineHeight: 1.5 }}>درجاتي — السجل السنوي</Typography>
              <Typography sx={{ color: "#7b8998", fontSize: 12 }}>متابعة درجات المواد المعتمدة</Typography>
            </Box>
          </Stack>
          {registerError && <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, color: "error.main" }}>{registerError}</Paper>}
          {!register && !registerError && <Stack alignItems="center" gap={1.5} sx={{ py: 7 }}><CircularProgress size={27} /><Typography color="text.secondary">جارٍ تحميل السجل السنوي...</Typography></Stack>}
          {register && !record && <Paper elevation={0} sx={{ p: 3, border: "1px solid #e1e8f0", borderRadius: 3 }}>هذه المادة غير مدرجة في السجل السنوي</Paper>}
          {record && (
            <Stack gap={2}>
              <Paper elevation={0} sx={{ px: { xs: 2, sm: 2.5 }, py: 2, border: "1px solid #e2eaf1", borderRadius: "18px", background: "#fff" }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5}>
                  <Stack direction="row" alignItems="center" gap={1.4}>
                    <Box sx={{ width: 45, height: 45, display: "grid", placeItems: "center", borderRadius: "13px", bgcolor: colorTokens.blueLight, color: colorTokens.navy }}><MenuBookRounded /></Box>
                    <Box><Typography sx={{ fontWeight: 800, fontSize: 18, color: colorTokens.navyDeep }}>{record.subjectName || subjectDetails.subjectName}</Typography><Typography sx={{ color: "#8593a2", fontSize: 12 }}>{record.term?.name || subjectDetails.termLabel}</Typography></Box>
                  </Stack>
                  <Chip size="small" icon={approved ? <FactCheckRounded /> : undefined} label={approved ? "معتمد" : "لم يُعتمد بعد"} sx={{ color: approved ? "#187e59" : "#976321", bgcolor: approved ? "#e9f7ef" : "#fff4df", fontWeight: 800, "& .MuiChip-icon": { color: "inherit" } }} />
                </Stack>
              </Paper>
              {!approved ? (
                <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3 }, border: "1px solid #f0dfbd", bgcolor: "#fffaf0", borderRadius: "18px" }}>
                  <Typography sx={{ fontWeight: 800, color: colorTokens.navyDeep, mb: .5 }}>الدرجات غير متاحة حاليًا</Typography>
                  <Typography sx={{ fontSize: 13, color: "#8c7653" }}>ستظهر درجات هذه المادة بعد اعتماد السجل السنوي من إدارة المدرسة.</Typography>
                </Paper>
              ) : (
                <>
                  <Paper elevation={0} sx={{ p: { xs: 2.2, sm: 2.8 }, border: "1px solid #dce8f3", borderRadius: "18px", background: "linear-gradient(115deg,#f4f9fe,#fff)" }}>
                    <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1.8}>
                      <Box><Typography sx={{ fontSize: 13, fontWeight: 700, color: "#687e94" }}>المجموع النهائي</Typography><Stack direction="row" alignItems="baseline" gap={.8}><Typography sx={{ fontSize: { xs: 33, sm: 39 }, fontWeight: 900, color: colorTokens.navyDeep, lineHeight: 1.5 }}>{fmt(record.total)}</Typography><Typography sx={{ color: "#8191a1", fontWeight: 600 }}>/ 100</Typography></Stack></Box>
                      <Box sx={{ minWidth: { sm: 185 }, alignSelf: { xs: "stretch", sm: "center" } }}><Typography sx={{ fontSize: 12, color: colorTokens.navy, fontWeight: 800, mb: .8, textAlign: "left" }}>{scorePercent}%</Typography><Box sx={{ height: 9, overflow: "hidden", bgcolor: "#e1e9f1", borderRadius: 9 }}><Box sx={{ height: "100%", width: `${scorePercent}%`, bgcolor: colorTokens.green, borderRadius: 9 }} /></Box></Box>
                    </Stack>
                  </Paper>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: `repeat(${scoreCards.length}, minmax(0, 1fr))` }, gap: 1.5 }}>
                    {scoreCards.map(card => (
                      <Paper key={card.label} elevation={0} sx={{ border: "1px solid #e4ebf2", borderRadius: "16px", p: 2, minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}><Box sx={{ width: 35, height: 35, display: "grid", placeItems: "center", borderRadius: "10px", bgcolor: card.tint, color: card.color }}>{card.icon}</Box><Typography sx={{ color: colorTokens.navyDeep, fontWeight: 750, fontSize: 13 }}>{card.label}</Typography></Stack>
                        <Stack direction="row" alignItems="baseline" gap={.5}><Typography sx={{ fontSize: 25, fontWeight: 900, color: colorTokens.navyDeep }}>{fmt(card.score)}</Typography><Typography sx={{ fontSize: 12, color: "#7b8b9b" }}>/ {fmt(card.max)}</Typography></Stack>
                        <Box sx={{ bgcolor: "#edf2f7", height: 5, borderRadius: 6, mt: 1.5, overflow: "hidden" }}><Box sx={{ bgcolor: card.color, width: `${getPercentage(Number(card.score) || 0, Number(card.max))}%`, height: "100%", borderRadius: 6 }} /></Box>
                      </Paper>
                    ))}
                  </Box>
                </>
              )}
            </Stack>
          )}
        </Box>
      </Container>
    );
  }
  return (
    <Container noSidebar={true}>
      <Box dir="rtl" sx={{ width: "100%" }}>
        <Paper
          elevation={0}
          sx={{
            mb: 1.6,
            px: { xs: 1.5, sm: 2, md: 2.4 },
            py: { xs: 1.4, md: 1.7 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderRadius: "20px",
            border: "1px solid rgba(18,47,77,.055)",
            background: "linear-gradient(120deg,#ffffff,#fbfdff)",
            boxShadow: "0 8px 24px rgba(18,47,77,.04)",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconButton
              onClick={() => navigate("/student-dashboard/subjects")}
              sx={{
                width: 40,
                height: 40,
                borderRadius: "12px",
                color: colorTokens.navy,
                backgroundColor: "#f2f6fa",
                border: "1px solid rgba(36,74,112,.06)",
                "&:hover": { backgroundColor: "#e8f0f7" },
              }}
            >
              <ArrowForwardRounded />
            </IconButton>

            <Box
              sx={{
                width: 43,
                height: 43,
                display: { xs: "none", sm: "grid" },
                placeItems: "center",
                borderRadius: "13px",
                color: colorTokens.blue,
                backgroundColor: colorTokens.blueLight,
              }}
            >
              <TrendingUpRounded sx={{ fontSize: 21 }} />
            </Box>

            <Box>
              <Typography
                component="h1"
                sx={{
                  color: colorTokens.navyDeep,
                  fontSize: { xs: "17px", md: "20px" },
                  fontWeight: 900,
                }}
              >
                درجاتي
              </Typography>

              <Typography sx={{ mt: 0.1, color: "#909ba6", fontSize: "9px" }}>
                تابع مستواك ودرجاتك في المادة
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            position: "relative",
            overflow: "hidden",
            mb: 1.5,
            p: { xs: 1.7, md: 2.2 },
            minHeight: { xs: 180, md: 170 },
            display: "flex",
            alignItems: "center",
            borderRadius: "23px",
            border: "1px solid rgba(78,141,204,.18)",
            background:
              "linear-gradient(120deg,#eef6ff 0%,#f9fcff 58%,#fff8ea 100%)",
            boxShadow: "0 10px 28px rgba(18,47,77,.045)",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              width: 150,
              height: 150,
              right: -70,
              bottom: -90,
              borderRadius: "50%",
              backgroundColor: "rgba(78,141,204,.08)",
            }}
          />

          <Box
            sx={{
              position: "absolute",
              width: 120,
              height: 120,
              left: -55,
              top: -70,
              borderRadius: "50%",
              backgroundColor: "rgba(211,164,79,.09)",
            }}
          />

          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            spacing={2}
            sx={{ position: "relative", zIndex: 1, width: "100%" }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" alignItems="center" spacing={1.1}>
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                    borderRadius: "16px",
                    color: colorTokens.blue,
                    backgroundColor: "#fff",
                    border: "1px solid rgba(78,141,204,.14)",
                  }}
                >
                  <MenuBookRounded sx={{ fontSize: 25 }} />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" sx={{ mb: 0.5, flexWrap: "wrap", gap: 0.6 }}>
                    {subjectDetails.subjectCode && (
                      <Chip
                        label={subjectDetails.subjectCode}
                        size="small"
                        sx={{
                          height: 24,
                          color: "#fff",
                          backgroundColor: colorTokens.blue,
                          fontSize: "8px",
                          fontWeight: 900,
                        }}
                      />
                    )}

                    <Chip
                      label={gradesData ? "بيانات الدرجات" : "لا توجد درجات بعد"}
                      size="small"
                      sx={{
                        height: 24,
                        color: gradesData ? colorTokens.green : colorTokens.orange,
                        backgroundColor: gradesData
                          ? colorTokens.greenLight
                          : colorTokens.orangeLight,
                        fontSize: "8px",
                        fontWeight: 900,
                      }}
                    />
                  </Stack>

                  <Typography
                    noWrap
                    sx={{
                      color: colorTokens.navyDeep,
                      fontSize: { xs: "21px", md: "26px" },
                      lineHeight: 1.2,
                      fontWeight: 900,
                    }}
                  >
                    {subjectDetails.subjectName}
                  </Typography>

                  <Typography sx={{ mt: 0.35, color: "#87939e", fontSize: "9px" }}>
                    ملخص واضح لدرجاتك وتقدمك في المادة
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" sx={{ mt: 1.4, flexWrap: "wrap", gap: 0.7 }}>
                <InfoChip icon={SchoolRounded} label={subjectDetails.termLabel} />
                <InfoChip
                  icon={MenuBookRounded}
                  label={`المعلم: ${subjectDetails.teacherName}`}
                />
                <InfoChip
                  icon={FactCheckRounded}
                  label={`${overallSummary.items} عناصر تقييم`}
                />
              </Stack>
            </Box>

            <Paper
              elevation={0}
              sx={{
                width: { xs: "100%", md: 235 },
                p: 1.5,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.3,
                borderRadius: "19px",
                backgroundColor: "rgba(255,255,255,.88)",
                border: "1px solid rgba(36,74,112,.06)",
              }}
            >
              <Box>
                <Typography sx={{ color: "#8b97a2", fontSize: "8px", fontWeight: 700 }}>
                  تقدمك الحالي
                </Typography>

                <Typography
                  sx={{
                    mt: 0.2,
                    color: colorTokens.navyDeep,
                    fontSize: "22px",
                    fontWeight: 900,
                  }}
                >
                  {overallSummary.grade} / {overallSummary.max}
                </Typography>

                <Typography sx={{ mt: 0.15, color: "#98a2ac", fontSize: "8px" }}>
                  مجموع الدرجات الحالية
                </Typography>
              </Box>

              <Box
                sx={{
                  position: "relative",
                  width: 72,
                  height: 72,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <CircularProgress
                  variant="determinate"
                  value={100}
                  size={72}
                  thickness={4}
                  sx={{ position: "absolute", color: "#e8eef3" }}
                />

                <CircularProgress
                  variant="determinate"
                  value={overallPercentage}
                  size={72}
                  thickness={4}
                  sx={{ position: "absolute", color: colorTokens.blue }}
                />

                <Typography
                  sx={{ color: colorTokens.navyDeep, fontSize: "15px", fontWeight: 900 }}
                >
                  {overallPercentage}%
                </Typography>
              </Box>
            </Paper>
          </Stack>
        </Paper>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(3,minmax(0,1fr))",
            },
            gap: 1,
            mb: 1.7,
          }}
        >
          <SummaryCard
            label="الدرجة الحالية"
            value={`${overallSummary.grade}/${overallSummary.max}`}
            note="مجموع درجاتك في المادة"
            Icon={SchoolRounded}
            color={colorTokens.green}
            background={colorTokens.greenLight}
          />

          <SummaryCard
            label="النسبة الكلية"
            value={`${overallPercentage}%`}
            note="أداؤك في عناصر التقييم"
            Icon={TrendingUpRounded}
            color={colorTokens.blue}
            background={colorTokens.blueLight}
          />

          <SummaryCard
            label="عناصر التقييم"
            value={overallSummary.items}
            note="عدد العناصر المسجلة"
            Icon={FactCheckRounded}
            color={colorTokens.orange}
            background={colorTokens.orangeLight}
          />
        </Box>

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: 1 }}
        >
          <Box>
            <Typography
              sx={{
                color: colorTokens.navyDeep,
                fontSize: { xs: "14px", md: "16px" },
                fontWeight: 900,
              }}
            >
              تفاصيل الدرجات
            </Typography>

            <Typography sx={{ mt: 0.1, color: "#98a2ac", fontSize: "8px" }}>
              تفاصيل كل عنصر تقييم في المادة
            </Typography>
          </Box>

          <Chip
            label={`${visibleSections.length} أقسام`}
            size="small"
            sx={{
              height: 27,
              color: colorTokens.navy,
              backgroundColor: "#f3f6f9",
              fontSize: "8px",
              fontWeight: 800,
            }}
          />
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "repeat(2,minmax(0,1fr))",
            },
            gap: 1.1,
          }}
        >
          {visibleSections.map((section) => (
            <GradeSectionCard key={section.key} section={section} />
          ))}
        </Box>
      </Box>
    </Container>
  );
};

const InfoChip = ({ icon: Icon, label }) => (
  <Chip
    icon={<Icon />}
    label={label}
    sx={{
      height: 31,
      color: colorTokens.navy,
      backgroundColor: "rgba(255,255,255,.82)",
      border: "1px solid rgba(36,74,112,.06)",
      fontSize: "8px",
      fontWeight: 800,
      "& .MuiChip-icon": {
        color: colorTokens.gold,
        fontSize: "15px",
      },
    }}
  />
);

const SummaryCard = ({ label, value, note, Icon, color, background }) => (
  <Paper
    elevation={0}
    sx={{
      p: 1.3,
      display: "flex",
      alignItems: "center",
      gap: 1,
      borderRadius: "16px",
      border: "1px solid rgba(18,47,77,.05)",
      backgroundColor: "#fff",
    }}
  >
    <Box
      sx={{
        width: 42,
        height: 42,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        borderRadius: "12px",
        color,
        backgroundColor: background,
      }}
    >
      <Icon sx={{ fontSize: 21 }} />
    </Box>

    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{
          color: colorTokens.navyDeep,
          fontSize: "17px",
          lineHeight: 1,
          fontWeight: 900,
        }}
      >
        {value}
      </Typography>

      <Typography sx={{ mt: 0.4, color: "#7f8b96", fontSize: "8px", fontWeight: 800 }}>
        {label}
      </Typography>

      <Typography noWrap sx={{ mt: 0.1, color: "#a0a9b1", fontSize: "7px" }}>
        {note}
      </Typography>
    </Box>
  </Paper>
);

const GradeSectionCard = ({ section }) => {
  const Icon = section.Icon;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        borderRadius: "19px",
        border: `1px solid ${section.border}`,
        backgroundColor: "#fff",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
      >
        <Stack direction="row" alignItems="center" spacing={0.9} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              borderRadius: "13px",
              color: section.color,
              backgroundColor: section.background,
            }}
          >
            <Icon sx={{ fontSize: 21 }} />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ color: colorTokens.navyDeep, fontSize: "11px", fontWeight: 900 }}
            >
              {section.label}
            </Typography>

            <Typography noWrap sx={{ mt: 0.15, color: "#929da7", fontSize: "7.5px" }}>
              {section.helperText}
            </Typography>
          </Box>
        </Stack>

        <Chip
          label={`${section.percentage}%`}
          size="small"
          sx={{
            height: 26,
            color: section.color,
            backgroundColor: section.background,
            fontSize: "8px",
            fontWeight: 900,
          }}
        />
      </Stack>

      <Box sx={{ mt: 1.3 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: 0.5 }}
        >
          <Typography sx={{ color: "#929da7", fontSize: "7.5px" }}>
            الدرجة الحالية
          </Typography>

          <Typography sx={{ color: colorTokens.navyDeep, fontSize: "8px", fontWeight: 900 }}>
            {section.totalGrade} / {section.totalMax}
          </Typography>
        </Stack>

        <Box
          sx={{
            height: 7,
            overflow: "hidden",
            borderRadius: "20px",
            backgroundColor: "#eef1f4",
          }}
        >
          <Box
            sx={{
              width: `${section.percentage}%`,
              height: "100%",
              borderRadius: "20px",
              backgroundColor: section.color,
              transition: "width .3s ease",
            }}
          />
        </Box>
      </Box>

      <Stack spacing={0.7} sx={{ mt: 1.2 }}>
        {section.entries.map((entry, index) => (
          <Box
            key={`${entry.title}-${index}`}
            sx={{
              p: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              borderRadius: "12px",
              backgroundColor: "#f8fafb",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{ color: colorTokens.navyDeep, fontSize: "8.5px", fontWeight: 800 }}
              >
                {entry.title}
              </Typography>

              <Typography sx={{ mt: 0.15, color: "#9aa4ae", fontSize: "7px" }}>
                {entry.hasGrade
                  ? `الدرجة ${entry.grade} من ${entry.max}`
                  : `بدون درجة من ${entry.max}`}
              </Typography>
            </Box>

            <Typography
              sx={{
                minWidth: 40,
                color: section.color,
                textAlign: "left",
                fontSize: "9px",
                fontWeight: 900,
              }}
            >
              {entry.hasGrade
                ? `${entry.percentage}%`
                : "—"}
            </Typography>
          </Box>
        ))}
      </Stack>
    </Paper>
  );
};

export default SubjectGrades;
