import { Box, Button, Stack, Typography } from "@mui/material";
import { AssignmentRounded, QuizRounded } from "@mui/icons-material";
import { SectionCard } from "./DashboardPrimitives";

export default function EvaluationsSummarySection({
  examsCount,
  projectsCount,
  pendingProjectCorrectionsCount,
  recentEvaluations,
  onNavigate,
}) {
  return (
    <SectionCard
      title="الاختبارات والمشروعات"
      subtitle="ملخص أعمال التقييم الخاصة بفصولك"
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 1.2,
        }}
      >
        <Button
          type="button"
          onClick={() => onNavigate("/teacher/exams")}
          sx={{
            p: 1.5,
            display: "block",
            textAlign: "right",
            border: "1px solid rgba(36,74,112,0.07)",
            borderRadius: "15px",
            color: "var(--color-navy-deep)",
            backgroundColor: "var(--color-white)",
            textTransform: "none",
            transition: "all .2s ease",
            "&:hover": {
              borderColor: "rgba(36,74,112,0.22)",
              backgroundColor: "rgba(36,74,112,0.02)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={1}
          >
            <QuizRounded sx={{ color: "var(--color-navy)", fontSize: 24 }} />
            <Typography sx={{ fontSize: "22px", fontWeight: 900 }}>
              {examsCount}
            </Typography>
          </Stack>
          <Typography sx={{ mt: 0.6, fontSize: "13.5px", fontWeight: 800 }}>
            اختباراتي
          </Typography>
          <Typography
            noWrap
            sx={{ mt: 0.3, color: "var(--color-muted)", fontSize: "11.5px" }}
          >
            التصحيح من تفاصيل الاختبار
          </Typography>
        </Button>

        <Button
          type="button"
          onClick={() => onNavigate("/teacher/projects")}
          sx={{
            p: 1.5,
            display: "block",
            textAlign: "right",
            border: "1px solid rgba(36,74,112,0.07)",
            borderRadius: "15px",
            color: "var(--color-navy-deep)",
            backgroundColor: "var(--color-white)",
            textTransform: "none",
            transition: "all .2s ease",
            "&:hover": {
              borderColor: "rgba(211,164,79,0.30)",
              backgroundColor: "var(--color-gold-soft)",
            },
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={1}
          >
            <AssignmentRounded sx={{ color: "var(--color-gold-dark)", fontSize: 24 }} />
            <Typography sx={{ fontSize: "22px", fontWeight: 900 }}>
              {projectsCount}
            </Typography>
          </Stack>
          <Typography sx={{ mt: 0.6, fontSize: "13.5px", fontWeight: 800 }}>
            مشروعاتي
          </Typography>
          <Typography
            noWrap
            sx={{ mt: 0.3, color: "var(--color-muted)", fontSize: "11.5px" }}
          >
            {pendingProjectCorrectionsCount} تسليم ينتظر التصحيح
          </Typography>
        </Button>
      </Box>

      {recentEvaluations.length > 0 && (
        <Stack spacing={1} sx={{ mt: 1.4 }}>
          {recentEvaluations.map((item) => (
            <Button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.path)}
              sx={{
                p: 1.1,
                justifyContent: "flex-start",
                gap: 1,
                textAlign: "right",
                borderRadius: "12px",
                color: "var(--color-navy-deep)",
                backgroundColor: "rgba(36,74,112,0.025)",
                textTransform: "none",
                "&:hover": { backgroundColor: "rgba(36,74,112,0.06)" },
              }}
            >
              {item.type === "exam" ? (
                <QuizRounded sx={{ fontSize: 19 }} />
              ) : (
                <AssignmentRounded sx={{ fontSize: 19 }} />
              )}
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: "13px", fontWeight: 800 }}>
                  {item.title}
                </Typography>
                <Typography
                  noWrap
                  sx={{ color: "var(--color-muted)", fontSize: "11.5px" }}
                >
                  {item.typeLabel} • {item.subject}
                </Typography>
              </Box>
            </Button>
          ))}
        </Stack>
      )}
    </SectionCard>
  );
}
