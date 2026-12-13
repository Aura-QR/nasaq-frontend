import { Box, Button, Paper, Skeleton, Stack, Typography } from "@mui/material";

export function SectionCard({ title, subtitle, action, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.8, sm: 2.4 },
        border: "1px solid rgba(36,74,112,0.08)",
        borderRadius: "20px",
        backgroundColor: "var(--color-cream)",
        boxShadow: "0 9px 24px rgba(18,47,77,0.055)",
      }}
    >
      <Stack
        direction="row"
        alignItems="flex-start"
        justifyContent="space-between"
        gap={1.2}
        sx={{ mb: 1.8 }}
      >
        <Box>
          <Typography
            component="h2"
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: "17px",
              fontWeight: 800,
            }}
          >
            {title}
          </Typography>
          <Typography
            sx={{
              mt: 0.35,
              color: "var(--color-muted)",
              fontSize: "12.5px",
            }}
          >
            {subtitle}
          </Typography>
        </Box>
        {action}
      </Stack>

      {children}
    </Paper>
  );
}

export function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <Stack
      alignItems="center"
      spacing={1}
      sx={{
        minHeight: 170,
        py: 2.5,
        px: 1.5,
        justifyContent: "center",
        textAlign: "center",
      }}
    >
      <Box
        sx={{
          width: 52,
          height: 52,
          display: "grid",
          placeItems: "center",
          color: "var(--color-gold-dark)",
          backgroundColor: "var(--color-gold-soft)",
          borderRadius: "15px",
          "& svg": { fontSize: 26 },
        }}
      >
        {icon}
      </Box>

      <Typography
        sx={{
          color: "var(--color-navy-deep)",
          fontSize: "14.5px",
          fontWeight: 800,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          maxWidth: 380,
          color: "var(--color-muted)",
          fontSize: "12.5px",
          lineHeight: 1.6,
        }}
      >
        {description}
      </Typography>

      {actionLabel && onAction && (
        <Button
          type="button"
          size="small"
          onClick={onAction}
          sx={{
            mt: 0.5,
            color: "var(--color-navy)",
            fontSize: "12.5px",
            fontWeight: 800,
            textTransform: "none",
          }}
        >
          {actionLabel}
        </Button>
      )}
    </Stack>
  );
}

export function DashboardSkeleton() {
  return (
    <Box
      dir="rtl"
      sx={{
        minHeight: "100vh",
        p: { xs: 2, md: 4 },
        backgroundColor: "var(--color-page)",
      }}
    >
      <Box sx={{ width: "100%", maxWidth: "1680px", mx: "auto" }}>
        <Skeleton
          variant="rounded"
          height={260}
          sx={{ mb: 2.5, borderRadius: "22px" }}
        />
        <Box
          sx={{
            mb: 2.5,
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 2,
          }}
        >
          {[1, 2, 3, 4].map((item) => (
            <Skeleton
              key={item}
              variant="rounded"
              height={100}
              sx={{ borderRadius: "18px" }}
            />
          ))}
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "1.4fr 0.6fr",
            },
            gap: 2.5,
          }}
        >
          <Skeleton variant="rounded" height={460} sx={{ borderRadius: "20px" }} />
          <Skeleton variant="rounded" height={460} sx={{ borderRadius: "20px" }} />
        </Box>
      </Box>
    </Box>
  );
}
