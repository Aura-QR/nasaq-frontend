import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import { ShieldRounded } from "@mui/icons-material";

export default function DutySupervisorBanner({ info }) {
  if (!info?.isAssigned) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 1,
        px: { xs: 1.2, md: 1.5 },
        py: { xs: 1.1, md: 1.25 },
        borderRadius: 2.5,
        border: "1.5px solid #dfbe72",
        bgcolor: "#fffaf0",
        boxShadow: "0 8px 20px rgba(173, 124, 34, .05)",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        gap={1}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              bgcolor: "#e2ae45",
              color: "#fff",
            }}
          >
            <ShieldRounded />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.8}
              flexWrap="wrap"
              useFlexGap
            >
              <Typography
                sx={{
                  color: "#b27713",
                  fontSize: { xs: 14, md: 16 },
                  fontWeight: 900,
                }}
              >
                أنت مكلّف بالمناوبة والإشراف اليوم
              </Typography>

              <Chip
                size="small"
                label="مناوب معتمد"
                sx={{
                  height: 26,
                  color: "#fff",
                  bgcolor: "#b78325",
                  fontSize: 10.5,
                  fontWeight: 900,
                }}
              />
            </Stack>

            <Typography
              sx={{
                mt: 0.35,
                color: "#42556a",
                fontSize: { xs: 11, md: 12 },
                lineHeight: 1.8,
              }}
            >
              {info.notes ||
                "يرجى متابعة انضباط الطابور، الفسحة، الممرات، وتنظيم دخول وخروج الطلاب."}
            </Typography>

            {info.names.length > 0 ? (
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.6}
                flexWrap="wrap"
                useFlexGap
                sx={{ mt: 0.7 }}
              >
                <Typography sx={{ color: "#7f8a96", fontSize: 10.5, fontWeight: 800 }}>
                  المناوبون اليوم:
                </Typography>

                {info.names.map((name) => (
                  <Chip
                    key={name}
                    size="small"
                    label={name}
                    sx={{
                      height: 25,
                      bgcolor: "#f1eee7",
                      color: "#51677b",
                      fontSize: 10.5,
                      fontWeight: 800,
                    }}
                  />
                ))}
              </Stack>
            ) : null}
          </Box>
        </Stack>
      </Stack>
    </Paper>
  );
}
