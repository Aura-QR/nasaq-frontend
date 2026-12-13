import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import { excusableDate } from "./checkIn.logic";

export default function TeacherMyStatsCard({ myStats }) {
  const navigate = useNavigate();
  const [showAbsenceDates, setShowAbsenceDates] = useState(false);

  if (!myStats) return null;

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
      <Typography fontWeight={900}>
        إحصائيات حضوري {myStats.term?.name ? `— ${myStats.term.name}` : ""}
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4,1fr)" },
          gap: 1,
          mt: 1,
        }}
      >
        <Typography>
          نسبة الحضور: {myStats.attendanceRate == null ? "—" : `${myStats.attendanceRate}%`}
        </Typography>
        <Button onClick={() => setShowAbsenceDates((v) => !v)}>
          أيام الغياب: {myStats.daysAbsent ?? "—"} ({myStats.daysAbsentExcused ?? "—"} بعذر)
        </Button>
        <Typography>
          أيام التأخير: {myStats.daysLate ?? "—"} ({myStats.totalLateMinutes ?? "—"} دقيقة)
        </Typography>
        <Typography>
          نسبة الانضباط: {myStats.punctualityRate == null ? "—" : `${myStats.punctualityRate}%`}
        </Typography>
      </Box>
      {showAbsenceDates &&
        (myStats.absentDates || []).map((d) => (
          <Stack key={d.date} direction="row" gap={1} alignItems="center">
            <Typography>
              {d.date} — {d.excused ? "بعذر مقبول" : "بدون عذر"}
            </Typography>
            {!d.excused &&
              (excusableDate(d.date) ? (
                <Button
                  onClick={() =>
                    navigate(`/teacher/absence-excuses?date=${encodeURIComponent(d.date)}`)
                  }
                >
                  تقديم عذر
                </Button>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  انتهت مدة تقديم العذر
                </Typography>
              ))}
          </Stack>
        ))}
      {myStats.overLimit === true && (
        <Alert severity="info">
          بلغت أيام غيابك بغير عذر الحدَّ المعتمد في المدرسة.
        </Alert>
      )}
    </Paper>
  );
}
