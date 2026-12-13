import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import {
  ArrowBackRounded,
  AssignmentRounded,
  GradeRounded,
  TaskAltRounded,
} from "@mui/icons-material";
import { formatDateTime } from "../teacherDashboard.logic";
import { EmptyState, SectionCard } from "./DashboardPrimitives";

export default function PendingCorrectionsSection({
  pendingCorrections,
  onNavigate,
}) {
  return (
    <SectionCard
      title="تصحيح المشروعات"
      subtitle="تسليمات الطلاب غير المصححة"
      action={
        <Button
          type="button"
          onClick={() => onNavigate("/teacher/grading/projects")}
          endIcon={<ArrowBackRounded />}
          sx={{
            color: "var(--color-navy)",
            fontSize: "13px",
            fontWeight: 800,
            textTransform: "none",
          }}
        >
          كل التسليمات
        </Button>
      }
    >
      {pendingCorrections.length > 0 ? (
        <Stack spacing={1.2}>
          {pendingCorrections.slice(0, 5).map((correction) => (
            <Paper
              key={correction.id}
              elevation={0}
              sx={{
                p: { xs: 1.4, sm: 1.8 },
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr auto",
                  sm: "48px minmax(0,1fr) auto",
                },
                alignItems: "center",
                gap: 1.5,
                border: "1px solid rgba(36,74,112,0.07)",
                borderRadius: "16px",
                backgroundColor: "var(--color-white)",
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  display: { xs: "none", sm: "grid" },
                  placeItems: "center",
                  color: "var(--color-gold-dark)",
                  backgroundColor: "var(--color-gold-soft)",
                  borderRadius: "12px",
                  "& svg": { fontSize: 22 },
                }}
              >
                <AssignmentRounded />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.8}>
                  <Chip
                    label={correction.typeLabel}
                    size="small"
                    sx={{
                      height: 24,
                      color: (theme) => theme.palette.brand.amberText,
                      backgroundColor: (theme) => theme.palette.brand.amberSoft,
                      fontSize: "11.5px",
                      fontWeight: 800,
                    }}
                  />
                  <Typography
                    noWrap
                    sx={{
                      color: "var(--color-navy-deep)",
                      fontSize: "14.5px",
                      fontWeight: 800,
                    }}
                  >
                    {correction.title}
                  </Typography>
                </Stack>

                <Typography
                  noWrap
                  sx={{ mt: 0.4, color: "var(--color-muted)", fontSize: "12.5px" }}
                >
                  {correction.student} • {correction.subject} •{" "}
                  {formatDateTime({ date: correction.date })}
                </Typography>
              </Box>

              <Button
                type="button"
                size="small"
                variant="contained"
                startIcon={<GradeRounded />}
                onClick={() => onNavigate(correction.path)}
                sx={{
                  minHeight: 38,
                  px: 1.8,
                  borderRadius: "11px",
                  color: "var(--color-white)",
                  backgroundColor: "var(--color-navy)",
                  fontSize: "12.5px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { marginLeft: "6px", marginRight: 0 },
                  "& svg": { fontSize: "16px !important" },
                  "&:hover": { backgroundColor: "var(--color-navy-deep)" },
                }}
              >
                تصحيح الآن
              </Button>
            </Paper>
          ))}

          {pendingCorrections.length > 5 && (
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "12.5px",
                fontWeight: 700,
                pt: 0.5,
              }}
            >
              يوجد {pendingCorrections.length - 5} تسليم إضافي ينتظر التصحيح.
            </Typography>
          )}
        </Stack>
      ) : (
        <EmptyState
          icon={<TaskAltRounded />}
          title="لا توجد تسليمات تحتاج تصحيح"
          description="عند تسليم الطلاب للمشروعات ستظهر التسليمات غير المصححة هنا تلقائيًا."
        />
      )}
    </SectionCard>
  );
}
