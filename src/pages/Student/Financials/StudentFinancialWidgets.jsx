import {
  Avatar,
  Box,
  Chip,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  ArrowBackRounded,
  CheckCircleRounded,
  EventRounded,
  ScheduleRounded,
} from "@mui/icons-material";

import Container from "@/components/Container/Container";
import Loading from "@/components/Loading";

import {
  formatDate,
  formatMoney,
  mapInstallmentStatus,
} from "@/utils/financial/financialUtils";

import {
  INSTALLMENT_TABLE_COLUMNS,
  STUDENT_FINANCIAL_COLORS as COLORS,
  getStatusTheme,
  normalizeStatus,
} from "./studentFinancials.logic";

export const StudentFinancialLoading = () => (
  <Container noSidebar={true}>
    <Loading />
  </Container>
);

export const StudentFinancialPageShell = ({
  boxSx = { width: "100%", pb: 3 },
  children,
}) => (
  <Container noSidebar={true}>
    <Box dir="rtl" sx={boxSx || undefined}>
      {children}
    </Box>
  </Container>
);

export const StudentFinancialPageHeader = ({
  onBack,
  title,
  subtitle,
  icon: Icon,
  iconColor,
  iconBackground,
}) => (
  <Paper
    elevation={0}
    sx={{
      px: {
        xs: 1.5,
        md: 2,
      },
      py: 1.1,
      borderRadius: "18px",
      border: `1px solid ${COLORS.border}`,
      background: "linear-gradient(90deg,#ffffff 0%,#f7fbff 100%)",
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
    >
      <Stack direction="row" spacing={1} alignItems="center">
        <IconButton
          onClick={onBack}
          sx={{
            width: 38,
            height: 38,
            borderRadius: "12px",
            bgcolor: COLORS.blueLight,
            color: COLORS.navy,
            border: "1px solid #dde9f4",
            "&:hover": {
              bgcolor: "#e2f0fc",
            },
          }}
        >
          <ArrowBackRounded />
        </IconButton>

        <Box>
          <Typography
            sx={{
              color: COLORS.deepNavy,
              fontWeight: 900,
              fontSize: {
                xs: "16px",
                md: "19px",
              },
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: COLORS.gray,
              fontSize: "8px",
            }}
          >
            {subtitle}
          </Typography>
        </Box>
      </Stack>

      <Avatar
        variant="rounded"
        sx={{
          width: 42,
          height: 42,
          borderRadius: "13px",
          bgcolor: iconBackground,
          color: iconColor,
        }}
      >
        <Icon />
      </Avatar>
    </Stack>
  </Paper>
);

export const StudentFinancialEmptyCard = ({
  icon: Icon,
  iconColor,
  iconBackground,
  message,
  minHeight = 220,
  borderRadius = "20px",
}) => (
  <Paper
    elevation={0}
    sx={{
      mt: 1.5,
      minHeight,
      borderRadius,
      border: `1px solid ${COLORS.border}`,
      display: "grid",
      placeItems: "center",
      p: 3,
    }}
  >
    <Stack alignItems="center" spacing={1}>
      <Avatar
        sx={{
          width: 58,
          height: 58,
          bgcolor: iconBackground,
          color: iconColor,
        }}
      >
        <Icon />
      </Avatar>

      <Typography
        sx={{
          color: COLORS.deepNavy,
          fontWeight: 900,
          fontSize: "15px",
        }}
      >
        {message}
      </Typography>
    </Stack>
  </Paper>
);

export const StudentFinancialSummaryBanner = ({
  icon: Icon,
  iconColor,
  iconBackground,
  title,
  subtitle,
  chips,
  variant = "standard",
}) => {
  const isRecord = variant === "record";

  return (
    <Paper
      elevation={0}
      sx={{
        mt: 1.5,
        ...(isRecord
          ? {
              px: { xs: 1.5, md: 2 },
              py: 1.3,
              borderRadius: "18px",
            }
          : {
              p: { xs: 1.5, md: 1.8 },
              borderRadius: "20px",
            }),
        border: `1px solid ${COLORS.border}`,
        background:
          "linear-gradient(90deg,#ffffff 0%,#fbfdff 58%,#fffaf2 100%)",
      }}
    >
      <Stack
        direction={{
          xs: "column",
          ...(isRecord ? { sm: "row" } : { md: "row" }),
        }}
        alignItems={{
          xs: "stretch",
          ...(isRecord ? { sm: "center" } : { md: "center" }),
        }}
        justifyContent="space-between"
        spacing={isRecord ? 1 : 1.2}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Avatar
            variant="rounded"
            sx={{
              width: isRecord ? 44 : 45,
              height: isRecord ? 44 : 45,
              borderRadius: "13px",
              bgcolor: iconBackground,
              color: iconColor,
            }}
          >
            <Icon />
          </Avatar>

          <Box>
            <Typography
              sx={{
                color: COLORS.deepNavy,
                fontWeight: 900,
                fontSize: "14px",
              }}
            >
              {title}
            </Typography>

            <Typography
              sx={{
                ...(isRecord ? {} : { mt: 0.15 }),
                color: COLORS.gray,
                fontSize: "8px",
              }}
            >
              {subtitle}
            </Typography>
          </Box>
        </Stack>

        <Stack
          direction="row"
          spacing={isRecord ? 0.8 : 0.7}
          useFlexGap
          flexWrap="wrap"
        >
          {chips}
        </Stack>
      </Stack>
    </Paper>
  );
};

export const StudentFinancialStatsGrid = ({ children }) => (
  <Box
    sx={{
      mt: 1.2,
      display: "grid",
      gridTemplateColumns: {
        xs: "1fr",
        sm: "repeat(3,minmax(0,1fr))",
      },
      gap: 1,
    }}
  >
    {children}
  </Box>
);

export const StudentFinancialStatCard = ({
  title,
  value,
  icon: Icon,
  color,
  background,
  hoverEffect = false,
}) => (
  <Paper
    elevation={0}
    sx={{
      p: 1.5,
      minHeight: 88,
      borderRadius: "16px",
      border: `1px solid ${COLORS.border}`,
      display: "flex",
      alignItems: "center",
      gap: 1.1,
      ...(hoverEffect
        ? {
            transition: ".2s",
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: "0 8px 20px rgba(18,47,77,.05)",
            },
          }
        : {}),
    }}
  >
    <Avatar
      variant="rounded"
      sx={{
        width: 42,
        height: 42,
        borderRadius: "12px",
        bgcolor: background,
        color,
      }}
    >
      <Icon sx={{ fontSize: 21 }} />
    </Avatar>

    <Box sx={hoverEffect ? { minWidth: 0 } : undefined}>
      <Typography
        sx={{
          color: COLORS.gray,
          fontSize: "8px",
          fontWeight: 700,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          mt: 0.2,
          color,
          fontSize: {
            xs: "14px",
            md: "17px",
          },
          fontWeight: 900,
          ...(hoverEffect ? { lineHeight: 1.25 } : {}),
        }}
      >
        {value}
      </Typography>
    </Box>
  </Paper>
);

export const StudentFinancialSectionCard = ({
  title,
  subtitle,
  badge,
  mt = 1.5,
  mdPadding = 1.8,
  headerMb = 1.2,
  children,
}) => (
  <Paper
    elevation={0}
    sx={{
      mt,
      p: {
        xs: 1.5,
        md: mdPadding,
      },
      borderRadius: "20px",
      border: `1px solid ${COLORS.border}`,
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={1}
      sx={{ mb: headerMb }}
    >
      <Box>
        <Typography
          sx={{
            color: COLORS.deepNavy,
            fontWeight: 900,
            fontSize: "15px",
          }}
        >
          {title}
        </Typography>

        <Typography
          sx={{
            mt: 0.15,
            color: COLORS.gray,
            fontSize: "8px",
          }}
        >
          {subtitle}
        </Typography>
      </Box>

      {badge}
    </Stack>

    {children}
  </Paper>
);

export const StudentFinancialInstallmentsTable = ({
  installments = [],
  emptyMessage = "لا توجد أقساط لعرضها",
  emptyMinHeight,
  size = "default",
  statusVariant = "default",
  showStatusIcon = false,
  rowHoverBorder = false,
}) => {
  const isCompact = size === "compact";
  const resolvedEmptyMinHeight = emptyMinHeight ?? (isCompact ? 54 : 100);
  const gridTemplateColumns = isCompact
    ? "0.6fr 1fr 1fr 1fr 0.9fr"
    : "0.65fr 1fr 1fr 1fr 0.9fr";

  if (installments.length === 0) {
    return (
      <Box
        sx={{
          minHeight: resolvedEmptyMinHeight,
          display: "grid",
          placeItems: "center",
          borderRadius: isCompact ? "11px" : "14px",
          bgcolor: COLORS.grayLight,
          border: "1px dashed #dfe5eb",
        }}
      >
        <Typography
          sx={{
            color: COLORS.gray,
            fontSize: isCompact ? "8px" : "10px",
            fontWeight: 700,
          }}
        >
          {emptyMessage}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        overflowX: "auto",
        ...(isCompact ? {} : { pb: 0.5 }),
      }}
    >
      <Box sx={{ minWidth: isCompact ? 680 : 720 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns,
            gap: isCompact ? 0.6 : 0.7,
            px: isCompact ? 0.9 : 1.1,
            py: isCompact ? 0.7 : 0.9,
            mb: isCompact ? 0.5 : 0.6,
            borderRadius: isCompact ? "10px" : "12px",
            bgcolor: COLORS.grayLight,
          }}
        >
          {INSTALLMENT_TABLE_COLUMNS.map((label) => (
            <Typography
              key={label}
              sx={{
                color: COLORS.gray,
                fontSize: isCompact ? "7px" : "8px",
                fontWeight: 900,
              }}
            >
              {label}
            </Typography>
          ))}
        </Box>

        <Stack spacing={isCompact ? 0.5 : 0.7}>
          {installments.map((item, index) => {
            const status = normalizeStatus(item?.status);
            const theme = getStatusTheme(status, statusVariant);

            return (
              <Box
                key={
                  item?._id || item?.id || item?.installmentNumber || index
                }
                sx={{
                  display: "grid",
                  gridTemplateColumns,
                  gap: isCompact ? 0.6 : 0.7,
                  alignItems: "center",
                  px: isCompact ? 0.9 : 1.1,
                  py: isCompact ? 0.8 : 1,
                  borderRadius: isCompact ? "10px" : "12px",
                  border: `1px solid ${COLORS.border}`,
                  ...(!isCompact
                    ? {
                        bgcolor: "#fff",
                        ...(rowHoverBorder
                          ? {
                              transition: ".2s",
                              "&:hover": {
                                bgcolor: "#fbfdff",
                                borderColor: "#d8e4ee",
                              },
                            }
                          : {
                              "&:hover": {
                                bgcolor: "#fbfdff",
                              },
                            }),
                      }
                    : {}),
                }}
              >
                <Typography
                  sx={{
                    color: COLORS.deepNavy,
                    fontSize: isCompact ? "9px" : "10px",
                    fontWeight: 900,
                  }}
                >
                  #{item?.installmentNumber ?? index + 1}
                </Typography>

                <Typography
                  sx={{
                    color: COLORS.deepNavy,
                    fontSize: isCompact ? "8px" : "10px",
                    fontWeight: 800,
                  }}
                >
                  {formatMoney(item?.amount)}
                </Typography>

                <Typography
                  sx={{
                    color: COLORS.green,
                    fontSize: isCompact ? "8px" : "10px",
                    fontWeight: 800,
                  }}
                >
                  {formatMoney(item?.paidAmount)}
                </Typography>

                <Stack
                  direction="row"
                  spacing={isCompact ? 0.4 : 0.5}
                  alignItems="center"
                >
                  <EventRounded
                    sx={{
                      color: COLORS.gray,
                      fontSize: isCompact ? 12 : 14,
                    }}
                  />

                  <Typography
                    sx={{
                      color: COLORS.deepNavy,
                      fontSize: isCompact ? "7.5px" : "9px",
                      fontWeight: 700,
                    }}
                  >
                    {formatDate(item?.dueDate)}
                  </Typography>
                </Stack>

                <Chip
                  icon={
                    showStatusIcon ? (
                      status === "paid" ? (
                        <CheckCircleRounded />
                      ) : (
                        <ScheduleRounded />
                      )
                    ) : undefined
                  }
                  label={mapInstallmentStatus(item?.status)}
                  sx={{
                    justifySelf: "start",
                    height: isCompact ? 23 : 26,
                    bgcolor: theme.background,
                    color: theme.color,
                    fontWeight: 900,
                    fontSize: isCompact ? "6.5px" : "7px",
                    ...(showStatusIcon
                      ? {
                          "& .MuiChip-icon": {
                            color: theme.color,
                            fontSize: 13,
                          },
                        }
                      : {}),
                  }}
                />
              </Box>
            );
          })}
        </Stack>
      </Box>
    </Box>
  );
};
