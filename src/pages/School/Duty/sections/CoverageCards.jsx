import {
  CalendarMonthRounded,
  CheckCircleRounded,
  DeleteOutlineRounded,
  Groups2Rounded,
  PersonAddAlt1Rounded,
  ShieldRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import { COVER_REASON_LABELS, DAY_NAMES } from "@/APIs/school/duty";
import { adminRoleLabel } from "../coverageBoard.logic";

export const SummaryRow = ({ board, stats, coveredRatio, onEditSupervisors }) => {
  const absentCount = (board.absentTeachers ?? []).length;
  const leaveCount = (board.onLeave ?? []).length;

  return (
    <Box
      sx={{
        mb: 1.25,
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
        gap: 1,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 1.4,
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          bgcolor: "var(--color-cream)",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "10px",
                fontWeight: 700,
              }}
            >
              {DAY_NAMES[board.dayOfWeek] ?? board.dayOfWeek} · {board.date}
            </Typography>
            <Typography
              sx={{
                mt: 0.25,
                color: "var(--color-navy-deep)",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              {stats.covered} / {stats.needCover}
            </Typography>
            <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
              حصة متغطية
            </Typography>
          </Box>
          <Box
            sx={{
              width: 40,
              height: 40,
              display: "grid",
              placeItems: "center",
              color: "var(--color-gold-dark)",
              bgcolor: "var(--color-gold-soft)",
              borderRadius: "12px",
            }}
          >
            <CalendarMonthRounded />
          </Box>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={coveredRatio}
          sx={{ mt: 1.1, height: 5, borderRadius: 4 }}
          color={stats.uncovered > 0 ? "warning" : "success"}
        />
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 1.4,
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          bgcolor: "var(--color-cream)",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "10px",
                fontWeight: 700,
              }}
            >
              الغياب والاستئذان
            </Typography>
            <Typography
              sx={{
                mt: 0.25,
                color: "var(--color-navy-deep)",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              {absentCount} غياب · {leaveCount} استئذان
            </Typography>
          </Box>
          <Box
            sx={{
              width: 40,
              height: 40,
              display: "grid",
              placeItems: "center",
              color: "var(--color-gold-dark)",
              bgcolor: "var(--color-gold-soft)",
              borderRadius: "12px",
            }}
          >
            <Groups2Rounded />
          </Box>
        </Stack>
        <Stack direction="row" flexWrap="wrap" gap={0.6} sx={{ mt: 1 }}>
          {(board.absentTeachers ?? []).map((teacher) => (
            <Chip
              key={teacher.teacherId}
              size="small"
              color="error"
              variant="outlined"
              label={teacher.name ?? "—"}
            />
          ))}
          {(board.onLeave ?? []).map((teacher) => (
            <Chip
              key={`leave-${teacher.teacherId}`}
              size="small"
              color="warning"
              variant="outlined"
              label={`${teacher.name}${
                teacher.fromSlot ? ` · من ${teacher.fromSlot}` : ""
              }`}
            />
          ))}
          {absentCount === 0 && leaveCount === 0 && (
            <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
              لا يوجد غياب أو استئذان.
            </Typography>
          )}
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 1.4,
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          bgcolor: "var(--color-cream)",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "10px",
                fontWeight: 700,
              }}
            >
              مناوبة اليوم
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.6} sx={{ mt: 0.75 }}>
              {(board.supervisors?.teacherNames ?? []).length ? (
                board.supervisors.teacherNames.map((name, index) => (
                  <Chip
                    key={`${name}-${index}`}
                    size="small"
                    label={name}
                    sx={{ fontWeight: 800 }}
                  />
                ))
              ) : (
                <Typography
                  sx={{ color: "var(--color-muted)", fontSize: "10px" }}
                >
                  لا يوجد مناوبة
                </Typography>
              )}
            </Stack>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ShieldRounded />}
            onClick={onEditSupervisors}
            sx={{ borderRadius: "10px", fontWeight: 800, whiteSpace: "nowrap" }}
          >
            تحديد
          </Button>
        </Stack>
        {board.supervisors?.notes && (
          <Typography
            sx={{ mt: 0.8, color: "var(--color-muted)", fontSize: "9px" }}
          >
            {board.supervisors.notes}
          </Typography>
        )}
      </Paper>
    </Box>
  );
};

export const Section = ({ title, count, emptyText, children }) => (
  <Paper
    elevation={0}
    sx={{
      p: { xs: 1.2, md: 1.6 },
      border: "1px solid rgba(36,74,112,0.08)",
      borderRadius: "18px",
      bgcolor: "var(--color-cream)",
      minWidth: 0,
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ mb: 1.2 }}
    >
      <Typography
        sx={{
          color: "var(--color-navy-deep)",
          fontSize: "15px",
          fontWeight: 800,
        }}
      >
        {title}
      </Typography>
      <Chip
        size="small"
        label={count}
        sx={{
          color: "var(--color-gold-dark)",
          bgcolor: "var(--color-gold-soft)",
          fontWeight: 800,
        }}
      />
    </Stack>
    {count === 0 ? (
      <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 150 }}>
        <Typography
          sx={{
            color: "var(--color-muted)",
            fontSize: "11px",
            textAlign: "center",
          }}
        >
          {emptyText}
        </Typography>
      </Stack>
    ) : (
      <Stack spacing={0.85}>{children}</Stack>
    )}
  </Paper>
);

export const LectureLine = ({ item }) => (
  <Box>
    <Typography
      sx={{
        color: "var(--color-navy-deep)",
        fontSize: "12px",
        fontWeight: 800,
      }}
    >
      الحصة {item.slot} · {item.className ?? "—"}
      {item.roomNumber ? ` · ${item.roomNumber}` : ""}
    </Typography>
    <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
      {item.subjectName ?? "—"} · {item.absentTeacherName ?? "بدون معلم"}
      {" · "}
      {item.reason === "planned_absence" ? (
        <Chip size="small" color="info" label="غياب مسبق" />
      ) : (
        COVER_REASON_LABELS[item.reason] ?? item.reason
      )}
      {item.leaveAt ? ` من ${item.leaveAt}` : ""}
    </Typography>
  </Box>
);

export const UncoveredCard = ({ item, busy, onPick }) => (
  <Paper
    variant="outlined"
    sx={{
      p: 1.25,
      borderRadius: "14px",
      borderColor: "rgba(209,67,67,0.22)",
      bgcolor: "rgba(209,67,67,0.035)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 2,
      flexWrap: "wrap",
    }}
  >
    <LectureLine item={item} />
    <Stack direction="row" spacing={1} alignItems="center">
      <Chip
        size="small"
        label={`${item.suggestions?.length ?? 0} متاح`}
        color={item.suggestions?.length ? "success" : "default"}
        variant="outlined"
      />
      <Button
        variant="contained"
        size="small"
        startIcon={<PersonAddAlt1Rounded />}
        onClick={onPick}
        disabled={busy || !item.suggestions?.length}
      >
        اختر بديل
      </Button>
    </Stack>
  </Paper>
);

export const CoveredCard = ({ item, busy, onRemove }) => (
  <Paper
    variant="outlined"
    sx={{
      p: 1.25,
      borderRadius: "14px",
      borderColor: "rgba(22,134,95,0.20)",
      bgcolor: "rgba(22,134,95,0.035)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 2,
      flexWrap: "wrap",
    }}
  >
    <LectureLine item={item} />
    <Stack direction="row" spacing={1} alignItems="center">
      <Chip
        size="small"
        color="success"
        icon={<CheckCircleRounded />}
        label={item.substituteTeacherName}
      />
      {item.substituteType === "Admin" && (
        <Chip
          size="small"
          variant="outlined"
          label={adminRoleLabel(item.substituteRole)}
        />
      )}
      {item.ownerPresent && (
        <>
          <Chip size="small" color="warning" label="المعلمة حضرت" />
          <Button color="error" disabled={busy} onClick={onRemove}>
            إلغاء الاحتياط
          </Button>
        </>
      )}
      <Tooltip title="إلغاء التكليف">
        <span>
          <IconButton
            size="small"
            color="error"
            onClick={onRemove}
            disabled={busy}
          >
            <DeleteOutlineRounded fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  </Paper>
);
