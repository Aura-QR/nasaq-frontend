import { Box, Paper, Typography } from "@mui/material";

export default function TeacherStatsGrid({ stats }) {
  return (
    <Box
      sx={{
        mb: { xs: 2, md: 3 },
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
        gap: { xs: 1.5, sm: 2, md: 2.5 },
      }}
    >
      {stats.map((stat) => (
        <Paper
          key={stat.title}
          elevation={0}
          sx={{
            p: { xs: 1.8, sm: 2.2 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            minWidth: 0,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "18px",
            backgroundColor: "var(--color-cream)",
            boxShadow: "0 8px 22px rgba(18,47,77,0.05)",
            transition: "transform .2s ease, box-shadow .2s ease",
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: "0 12px 28px rgba(18,47,77,0.08)",
            },
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ color: "var(--color-muted)", fontSize: "13px", fontWeight: 700 }}>
              {stat.title}
            </Typography>
            <Typography
              sx={{
                mt: 0.4,
                color: "var(--color-navy-deep)",
                fontSize: { xs: "24px", sm: "28px", md: "32px" },
                fontWeight: 900,
                lineHeight: 1.1,
              }}
            >
              {stat.value}
            </Typography>
            <Typography
              noWrap
              sx={{ mt: 0.4, color: "var(--color-muted)", fontSize: "12px", fontWeight: 600 }}
            >
              {stat.helper}
            </Typography>
          </Box>

          <Box
            sx={{
              width: { xs: 44, sm: 52 },
              height: { xs: 44, sm: 52 },
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              color: "var(--color-gold-dark)",
              backgroundColor: "var(--color-gold-soft)",
              border: "1px solid rgba(211,164,79,0.20)",
              borderRadius: "14px",
              "& svg": { fontSize: { xs: 22, sm: 26 } },
            }}
          >
            {stat.icon}
          </Box>
        </Paper>
      ))}
    </Box>
  );
}
