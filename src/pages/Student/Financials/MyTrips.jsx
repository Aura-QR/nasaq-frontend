import {
  Avatar,
  Box,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

import {
  CheckCircleRounded,
  PaymentsRounded,
  ReceiptLongRounded,
  RouteRounded,
  ScheduleRounded,
  TravelExploreRounded,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";

import { useMyTripsOverview } from "@/utils/hooks/apis/financials/useTrips";
import { formatMoney } from "@/utils/financial/financialUtils";

import {
  FEE_STATUS_LABELS,
  STUDENT_FINANCIAL_COLORS as COLORS,
  getStatusTheme,
  getTripRemaining,
  normalizeStatus,
} from "./studentFinancials.logic";

import {
  StudentFinancialInstallmentsTable,
  StudentFinancialLoading,
  StudentFinancialPageHeader,
  StudentFinancialPageShell,
  StudentFinancialSectionCard,
  StudentFinancialSummaryBanner,
} from "./StudentFinancialWidgets";

const MyTrips = () => {
  const navigate = useNavigate();

  const {
    allTrips = [],
    enrolledTrips = [],
    loading,
  } = useMyTripsOverview();

  if (loading) {
    return <StudentFinancialLoading />;
  }

  return (
    <StudentFinancialPageShell>
      <StudentFinancialPageHeader
        onBack={() => navigate("/student-dashboard")}
        title="رحلاتي"
        subtitle="الرحلات المتاحة والاشتراكات والمدفوعات"
        icon={TravelExploreRounded}
        iconColor={COLORS.green}
        iconBackground={COLORS.greenLight}
      />

      <StudentFinancialSummaryBanner
        icon={TravelExploreRounded}
        iconColor={COLORS.green}
        iconBackground={COLORS.greenLight}
        title="ملخص الرحلات"
        subtitle="الرحلات المتاحة والرحلات المشترك بها"
        chips={
          <>
            <Chip
              icon={<RouteRounded />}
              label={`${allTrips.length} رحلة متاحة`}
              sx={{
                height: 29,
                bgcolor: COLORS.blueLight,
                color: COLORS.blue,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.blue,
                  fontSize: 14,
                },
              }}
            />

            <Chip
              icon={<CheckCircleRounded />}
              label={`${enrolledTrips.length} مشترك بها`}
              sx={{
                height: 29,
                bgcolor: COLORS.greenLight,
                color: COLORS.green,
                fontWeight: 900,
                fontSize: "8px",
                "& .MuiChip-icon": {
                  color: COLORS.green,
                  fontSize: 14,
                },
              }}
            />
          </>
        }
      />

      <StudentFinancialSectionCard
        title="كل الرحلات المتاحة"
        subtitle="الرحلات المضافة من المدرسة"
        mt={1.3}
        mdPadding={1.8}
        headerMb={1.2}
        badge={
          <Chip
            label={`${allTrips.length} رحلة`}
            sx={{
              height: 28,
              bgcolor: COLORS.grayLight,
              color: COLORS.navy,
              fontWeight: 900,
              fontSize: "8px",
            }}
          />
        }
      >
        {allTrips.length === 0 ? (
          <EmptyState
            icon={RouteRounded}
            title="لا توجد رحلات متاحة حاليًا"
            description="ستظهر الرحلات هنا عند إضافتها من المدرسة"
          />
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2,minmax(0,1fr))",
                xl: "repeat(3,minmax(0,1fr))",
              },
              gap: 1,
            }}
          >
            {allTrips.map((trip, index) => (
              <AvailableTripCard
                key={trip?.tripTemplateId || trip?._id || trip?.id || index}
                trip={trip}
              />
            ))}
          </Box>
        )}
      </StudentFinancialSectionCard>

      <StudentFinancialSectionCard
        title="الرحلات المشترك بها"
        subtitle="تفاصيل الرسوم والأقساط للرحلات المسجلة"
        mt={1.3}
        mdPadding={1.8}
        headerMb={1.2}
        badge={
          <Chip
            label={`${enrolledTrips.length} رحلة`}
            sx={{
              height: 28,
              bgcolor: COLORS.greenLight,
              color: COLORS.green,
              fontWeight: 900,
              fontSize: "8px",
            }}
          />
        }
      >
        {enrolledTrips.length === 0 ? (
          <EmptyState
            icon={TravelExploreRounded}
            title="أنت غير مشترك حاليًا في أي رحلة"
            description="ستظهر تفاصيل الرحلات المسجلة هنا"
          />
        ) : (
          <Stack spacing={1}>
            {enrolledTrips.map((trip, index) => (
              <EnrolledTripCard
                key={trip?.tripId || trip?._id || trip?.id || index}
                trip={trip}
              />
            ))}
          </Stack>
        )}
      </StudentFinancialSectionCard>
    </StudentFinancialPageShell>
  );
};

const AvailableTripCard = ({ trip }) => {
  const enrolled = Boolean(trip?.isEnrolled);

  return (
    <Box
      sx={{
        p: 1.2,
        borderRadius: "15px",
        border: `1px solid ${COLORS.border}`,
        bgcolor: "#fff",
        transition: ".2s",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 8px 20px rgba(18,47,77,.05)",
        },
      }}
    >
      <Stack
        direction="row"
        alignItems="flex-start"
        justifyContent="space-between"
        spacing={1}
      >
        <Stack direction="row" spacing={0.8} sx={{ minWidth: 0 }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 38,
              height: 38,
              borderRadius: "11px",
              bgcolor: enrolled ? COLORS.greenLight : COLORS.blueLight,
              color: enrolled ? COLORS.green : COLORS.blue,
            }}
          >
            <RouteRounded sx={{ fontSize: 19 }} />
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                color: COLORS.deepNavy,
                fontSize: "11px",
                fontWeight: 900,
              }}
            >
              {trip?.name || "رحلة"}
            </Typography>

            <Typography
              sx={{
                mt: 0.3,
                color: COLORS.gray,
                fontSize: "8px",
                lineHeight: 1.6,
                minHeight: 25,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {trip?.description || "لا يوجد وصف"}
            </Typography>
          </Box>
        </Stack>

        <Chip
          label={enrolled ? "مشترك" : "غير مشترك"}
          sx={{
            height: 25,
            flexShrink: 0,
            bgcolor: enrolled ? COLORS.greenLight : COLORS.grayLight,
            color: enrolled ? COLORS.green : COLORS.gray,
            fontSize: "7px",
            fontWeight: 900,
          }}
        />
      </Stack>

      <Box
        sx={{
          mt: 1,
          display: "grid",
          gridTemplateColumns: "repeat(2,minmax(0,1fr))",
          gap: 0.7,
        }}
      >
        <SmallMoneyTile
          title="رسوم الرحلة"
          value={formatMoney(trip?.fee)}
          color={COLORS.blue}
          background={COLORS.blueLight}
          icon={ReceiptLongRounded}
        />

        <SmallMoneyTile
          title="المدفوع"
          value={formatMoney(trip?.totalPaid)}
          color={COLORS.green}
          background={COLORS.greenLight}
          icon={PaymentsRounded}
        />
      </Box>
    </Box>
  );
};

const EnrolledTripCard = ({ trip }) => {
  const remaining = getTripRemaining(trip);
  const status = normalizeStatus(trip?.status);
  const statusTheme = getStatusTheme(status);

  const installments = Array.isArray(trip?.installments)
    ? trip.installments
    : [];

  return (
    <Box
      sx={{
        borderRadius: "16px",
        border: `1px solid ${COLORS.border}`,
        bgcolor: "#fff",
        p: 1.3,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
      >
        <Stack
          direction="row"
          spacing={0.8}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Avatar
            variant="rounded"
            sx={{
              width: 38,
              height: 38,
              borderRadius: "11px",
              bgcolor: COLORS.greenLight,
              color: COLORS.green,
            }}
          >
            <RouteRounded sx={{ fontSize: 19 }} />
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                color: COLORS.deepNavy,
                fontSize: "11px",
                fontWeight: 900,
              }}
            >
              {trip?.name || "رحلة"}
            </Typography>

            <Typography
              sx={{
                mt: 0.1,
                color: COLORS.gray,
                fontSize: "7.5px",
              }}
            >
              تفاصيل الرسوم والأقساط
            </Typography>
          </Box>
        </Stack>

        <Chip
          label={FEE_STATUS_LABELS[status] || "غير مدفوعة"}
          sx={{
            height: 26,
            bgcolor: statusTheme.background,
            color: statusTheme.color,
            fontWeight: 900,
            fontSize: "7px",
          }}
        />
      </Stack>

      <Box
        sx={{
          mt: 1,
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3,minmax(0,1fr))",
          },
          gap: 0.7,
        }}
      >
        <SmallMoneyTile
          title="رسوم الرحلة"
          value={formatMoney(trip?.fee)}
          color={COLORS.blue}
          background={COLORS.blueLight}
          icon={ReceiptLongRounded}
        />

        <SmallMoneyTile
          title="إجمالي المدفوع"
          value={formatMoney(trip?.totalPaid)}
          color={COLORS.green}
          background={COLORS.greenLight}
          icon={PaymentsRounded}
        />

        <SmallMoneyTile
          title="المتبقي"
          value={formatMoney(remaining)}
          color={COLORS.red}
          background={COLORS.redLight}
          icon={ScheduleRounded}
        />
      </Box>

      <Box
        sx={{
          mt: 1,
          pt: 1,
          borderTop: `1px solid ${COLORS.border}`,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: 0.7 }}
        >
          <Typography
            sx={{
              color: COLORS.deepNavy,
              fontSize: "9px",
              fontWeight: 900,
            }}
          >
            الأقساط
          </Typography>

          <Chip
            label={`${installments.length} قسط`}
            sx={{
              height: 24,
              bgcolor: COLORS.purpleLight,
              color: COLORS.purple,
              fontWeight: 900,
              fontSize: "7px",
            }}
          />
        </Stack>

        <StudentFinancialInstallmentsTable
          installments={installments}
          emptyMessage="لا توجد أقساط لهذه الرحلة"
          size="compact"
          statusVariant="default"
          showStatusIcon={false}
        />
      </Box>
    </Box>
  );
};

const SmallMoneyTile = ({
  title,
  value,
  color,
  background,
  icon: Icon,
}) => (
  <Box
    sx={{
      p: 0.9,
      minHeight: 60,
      borderRadius: "12px",
      bgcolor: background,
      display: "flex",
      alignItems: "center",
      gap: 0.7,
    }}
  >
    <Avatar
      sx={{
        width: 30,
        height: 30,
        bgcolor: "#fff",
        color,
      }}
    >
      <Icon sx={{ fontSize: 16 }} />
    </Avatar>

    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{
          color,
          fontSize: "7px",
          fontWeight: 800,
        }}
      >
        {title}
      </Typography>

      <Typography
        noWrap
        sx={{
          mt: 0.1,
          color,
          fontSize: "10px",
          fontWeight: 900,
        }}
      >
        {value}
      </Typography>
    </Box>
  </Box>
);

const EmptyState = ({ icon: Icon, title, description }) => (
  <Box
    sx={{
      minHeight: 100,
      borderRadius: "14px",
      bgcolor: COLORS.grayLight,
      border: "1px dashed #dfe5eb",
      display: "grid",
      placeItems: "center",
      px: 2,
      py: 1.5,
    }}
  >
    <Stack spacing={0.4} alignItems="center" textAlign="center">
      <Icon
        sx={{
          color: "#a9b5bf",
          fontSize: 28,
        }}
      />

      <Typography
        sx={{
          color: COLORS.deepNavy,
          fontSize: "10px",
          fontWeight: 900,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          color: COLORS.gray,
          fontSize: "7.5px",
        }}
      >
        {description}
      </Typography>
    </Stack>
  </Box>
);

export default MyTrips;
