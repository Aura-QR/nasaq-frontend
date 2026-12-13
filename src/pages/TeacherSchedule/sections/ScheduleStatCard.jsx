import { Box, Paper, Stack, Typography } from "@mui/material";

const TONES = {
  blue: { iconBg: "#eef3f8", iconColor: "#1f4f78" },
  green: { iconBg: "#e7f4ed", iconColor: "#16845f" },
  gold: { iconBg: "#fff3d8", iconColor: "#b67a14" },
  red: { iconBg: "#fdecec", iconColor: "#c64343" },
};

export default function ScheduleStatCard({ icon, title, value, helper, tone = "blue" }) {
  const palette = TONES[tone] || TONES.blue;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.2,
        borderColor: "#e3e9ef",
        p: { xs: 0.75, md: 0.8 },
        minHeight: 62,
        boxShadow: "0 4px 12px rgba(25, 58, 86, 0.028)",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={0.9}
      >
        <Box sx={{ textAlign: "right", minWidth: 0 }}>
          <Typography sx={{ color: "#78879a", fontWeight: 800, fontSize: 9.8 }}>
            {title}
          </Typography>
          <Typography
            sx={{
              color: "#082a4b",
              fontWeight: 900,
              fontSize: 18,
              lineHeight: 1.15,
              mt: 0.2,
            }}
          >
            {value}
          </Typography>
          <Typography sx={{ color: "#a0aaba", fontSize: 8.8, mt: 0.15 }}>
            {helper}
          </Typography>
        </Box>

        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.6,
            display: "grid",
            placeItems: "center",
            bgcolor: palette.iconBg,
            color: palette.iconColor,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Stack>
    </Paper>
  );
}
