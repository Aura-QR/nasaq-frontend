import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { SectionCard } from "./DashboardPrimitives";

export default function QuickToolsSection({ quickTools }) {
  return (
    <SectionCard
      title="أدواتك السريعة"
      subtitle="انتقل مباشرة إلى أهم مهام المعلم اليومية"
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
          },
          gap: 1.5,
        }}
      >
        {quickTools.map((tool) => (
          <Button
            key={tool.title}
            type="button"
            onClick={tool.onClick}
            sx={{
              p: 2,
              minHeight: 88,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 1.5,
              textAlign: "right",
              border: tool.urgent
                ? "1px solid rgba(211,164,79,0.50)"
                : "1px solid rgba(36,74,112,0.08)",
              borderRadius: "16px",
              color: "var(--color-navy-deep)",
              backgroundColor: tool.urgent
                ? "rgba(255,248,230,0.78)"
                : "var(--color-white)",
              textTransform: "none",
              transition: "all .2s ease",
              "&:hover": {
                borderColor: "rgba(211,164,79,0.42)",
                backgroundColor: "var(--color-gold-soft)",
                transform: "translateY(-2px)",
                boxShadow: "0 8px 20px rgba(18,47,77,0.06)",
              },
            }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                color: "var(--color-gold-dark)",
                backgroundColor: "var(--color-gold-soft)",
                borderRadius: "13px",
                "& svg": { fontSize: 24 },
              }}
            >
              {tool.icon}
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction="row"
                spacing={0.8}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <Typography sx={{ fontSize: "14.5px", fontWeight: 800 }}>
                  {tool.title}
                </Typography>
                {tool.badge ? (
                  <Chip
                    size="small"
                    label={tool.badge}
                    sx={{
                      height: 22,
                      fontSize: "10.5px",
                      fontWeight: 800,
                      color: "var(--color-gold-dark)",
                      backgroundColor: "var(--color-gold-soft)",
                      border: "1px solid rgba(211,164,79,0.28)",
                    }}
                  />
                ) : null}
              </Stack>
              <Typography
                sx={{
                  mt: 0.4,
                  color: "var(--color-muted)",
                  fontSize: "12px",
                  lineHeight: 1.55,
                }}
              >
                {tool.description}
              </Typography>
            </Box>
          </Button>
        ))}
      </Box>
    </SectionCard>
  );
}
