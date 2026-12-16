import { Box, Stack } from "@mui/material";

import {
  EXPIRING_SOON_TAG_STYLE,
  getExpiringSoonLabel,
  getSubscriptionStatusMeta,
  isExpiringSoon,
} from "@/utils/platform/subscriptionStatus";

const SubscriptionStatusChip = ({
  status,
  daysLeft,
  size = "small",
}) => {
  const meta = getSubscriptionStatusMeta(status);
  const showExpiringTag = isExpiringSoon(status, daysLeft);

  const isSmall = size === "small";

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.6}
      sx={{ flexWrap: "wrap", rowGap: 0.5 }}
    >
      <Box
        component="span"
        sx={{
          px: isSmall ? 1 : 1.25,
          py: isSmall ? 0.35 : 0.45,
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          borderRadius: "999px",
          color: meta.textColor,
          backgroundColor: meta.bg,
          border: `1px solid ${meta.border}`,
          fontSize: isSmall ? "10px" : "11px",
          fontWeight: 800,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
        }}
      >
        <Box
          component="span"
          sx={{
            width: isSmall ? 6 : 7,
            height: isSmall ? 6 : 7,
            borderRadius: "50%",
            backgroundColor: meta.color,
            flexShrink: 0,
          }}
        />
        {meta.label || "—"}
      </Box>

      {showExpiringTag && (
        <Box
          component="span"
          sx={{
            px: 0.85,
            py: 0.3,
            display: "inline-flex",
            alignItems: "center",
            borderRadius: "999px",
            color: EXPIRING_SOON_TAG_STYLE.textColor,
            backgroundColor: EXPIRING_SOON_TAG_STYLE.bg,
            border: `1px solid ${EXPIRING_SOON_TAG_STYLE.border}`,
            fontSize: "9.5px",
            fontWeight: 800,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
          }}
        >
          {getExpiringSoonLabel(daysLeft)}
        </Box>
      )}
    </Stack>
  );
};

export default SubscriptionStatusChip;
