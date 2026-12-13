import {
  Box,
  Chip,
  Collapse,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { PersonOffRounded } from "@mui/icons-material";
import { band, pageCardSx, pct } from "../attendanceAdmin.logic";

export function Tiles({ items }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2,minmax(0,1fr))",
          sm: "repeat(3,minmax(0,1fr))",
          lg: `repeat(${items.length},minmax(0,1fr))`,
        },
        gap: 1,
      }}
    >
      {items.map(([label, value, hint, color]) => (
        <Paper key={label} variant="outlined" sx={{ p: 1.5, minWidth: 0 }}>
          <Typography color="text.secondary" variant="body2">
            {label}
          </Typography>
          <Typography fontWeight={900} fontSize={21} color={color || "text.primary"}>
            {value ?? "—"}
          </Typography>
          {hint && <Typography variant="caption">{hint}</Typography>}
        </Paper>
      ))}
    </Box>
  );
}

export function Rate({ value, bar, colorFor = band }) {
  return (
    <Box sx={{ color: colorFor(value), minWidth: 65 }}>
      <Typography variant="body2" fontWeight={800}>
        {pct(value)}
      </Typography>
      {bar && value != null && (
        <Box sx={{ height: 4, bgcolor: "#e5e9ef", borderRadius: 2 }}>
          <Box
            sx={{
              height: 4,
              width: `${Math.max(0, Math.min(100, value))}%`,
              bgcolor: colorFor(value),
              borderRadius: 2,
            }}
          />
        </Box>
      )}
    </Box>
  );
}

export function AbsentBanner({
  absentList,
  absentDayInfo,
  showAbsent,
  onToggleShow,
  getItemId,
  getItemName,
  labels,
}) {
  return (
    <Paper
      elevation={0}
      onClick={() => absentDayInfo.isWorkingDay && onToggleShow()}
      sx={{
        ...pageCardSx,
        p: 1.3,
        cursor: absentDayInfo.isWorkingDay ? "pointer" : "default",
        borderColor: "rgba(201,79,79,.18)",
        backgroundColor: "rgba(253,234,234,.52)",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <PersonOffRounded sx={{ color: "#C94848" }} />
          <Box>
            <Typography sx={{ color: "#A23E3E", fontSize: 12, fontWeight: 900 }}>
              {absentDayInfo.isWorkingDay
                ? labels.absentCountTitle(absentList.length)
                : absentDayInfo.message || "هذا اليوم إجازة رسمية للمدرسة"}
            </Typography>
            <Typography sx={{ color: "#8B6262", fontSize: 9 }}>
              {absentDayInfo.isWorkingDay
                ? "اضغط لعرض القائمة"
                : labels.offDaySubtitle}
            </Typography>
          </Box>
        </Stack>
        <Chip
          label={
            absentDayInfo.isWorkingDay
              ? showAbsent
                ? "إخفاء"
                : "عرض"
              : "إجازة"
          }
          size="small"
        />
      </Stack>

      <Collapse in={absentDayInfo.isWorkingDay && showAbsent}>
        <Divider sx={{ my: 1 }} />
        <Stack direction="row" flexWrap="wrap" gap={0.7}>
          {!absentList.length ? (
            <Typography sx={{ color: "#708198", fontSize: 10 }}>
              {labels.allPresentEmpty}
            </Typography>
          ) : (
            absentList.map((person, index) => (
              <Chip
                key={getItemId(person) || index}
                label={getItemName(person)}
                sx={{ backgroundColor: "#fff" }}
              />
            ))
          )}
        </Stack>
      </Collapse>
    </Paper>
  );
}
