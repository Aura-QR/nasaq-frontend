import {
  Box,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  CheckCircleRounded,
  GroupsRounded,
  WarningAmberRounded,
} from "@mui/icons-material";
import { EmptyState, SectionCard } from "./DashboardPrimitives";

export default function ClassesAndCompletionSection({
  classRows,
  completionRate,
  totalLecturesCount,
  unpreparedLecturesCount,
}) {
  return (
    <>
      <SectionCard
        title="فصولي"
        subtitle="الفصول المسندة إليك وعدد الطلاب"
      >
        {classRows.length > 0 ? (
          <Stack spacing={1}>
            {classRows.slice(0, 5).map((classItem) => (
              <Paper
                key={classItem.id}
                elevation={0}
                sx={{
                  p: 1.3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.2,
                  border: "1px solid rgba(36,74,112,0.07)",
                  borderRadius: "14px",
                  backgroundColor: "var(--color-white)",
                }}
              >
                <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      color: "var(--color-navy)",
                      backgroundColor: "rgba(36,74,112,0.06)",
                      borderRadius: "11px",
                      "& svg": { fontSize: 20 },
                    }}
                  >
                    <GroupsRounded />
                  </Box>

                  <Typography
                    noWrap
                    sx={{
                      color: "var(--color-navy-deep)",
                      fontSize: "13.5px",
                      fontWeight: 800,
                    }}
                  >
                    {classItem.label}
                  </Typography>
                </Stack>

                <Chip
                  label={`${classItem.students} طالب`}
                  size="small"
                  sx={{
                    flexShrink: 0,
                    height: 26,
                    color: (theme) => theme.palette.brand.successMain,
                    backgroundColor: (theme) => theme.palette.brand.successSoft,
                    fontSize: "11.5px",
                    fontWeight: 800,
                  }}
                />
              </Paper>
            ))}
          </Stack>
        ) : (
          <EmptyState
            icon={<GroupsRounded />}
            title="لا توجد فصول مرتبطة بحسابك"
            description="ستظهر هنا الفصول المسندة إليك من الإدارة."
          />
        )}
      </SectionCard>

      <Paper
        elevation={0}
        sx={{
          p: 2.2,
          overflow: "hidden",
          borderRadius: "20px",
          color: "var(--color-white)",
          background:
            "linear-gradient(145deg, var(--color-navy), var(--color-navy-deep))",
          boxShadow: "0 13px 32px rgba(18,47,77,0.14)",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1.5}
        >
          <Box>
            <Typography
              sx={{
                color: "var(--color-gold-light)",
                fontSize: "12.5px",
                fontWeight: 800,
              }}
            >
              اكتمال التحضير
            </Typography>
            <Typography
              sx={{ mt: 0.5, fontSize: "26px", fontWeight: 900, lineHeight: 1.1 }}
            >
              {completionRate}%
            </Typography>
          </Box>

          {completionRate === 100 ? (
            <CheckCircleRounded sx={{ color: "var(--color-gold-light)", fontSize: 36 }} />
          ) : (
            <WarningAmberRounded sx={{ color: "var(--color-gold-light)", fontSize: 36 }} />
          )}
        </Stack>

        <Typography
          sx={{
            mt: 0.8,
            color: "rgba(255,255,255,0.72)",
            fontSize: "13px",
            lineHeight: 1.6,
          }}
        >
          {totalLecturesCount === 0
            ? "لم تتم إضافة حصص إلى جدولك حتى الآن."
            : unpreparedLecturesCount === 0
              ? "كل حصص جدولك لديها تحضير."
              : `متبقي ${unpreparedLecturesCount} حصة بدون تحضير.`}
        </Typography>

        <LinearProgress
          variant="determinate"
          value={completionRate}
          sx={{
            height: 9,
            mt: 1.8,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.14)",
            "& .MuiLinearProgress-bar": {
              borderRadius: 999,
              backgroundColor: "var(--color-gold-light)",
            },
          }}
        />
      </Paper>
    </>
  );
}
