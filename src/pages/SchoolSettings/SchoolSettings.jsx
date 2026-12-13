import {
  RestartAltRounded,
  SaveRounded,
  SettingsRounded,
  WarningAmberRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
} from "@mui/material";

import Back from "@/components/Back/Back";
import Container from "@/components/Container/Container";
import Loading from "@/components/Loading";
import AbsenceLimitSetting from "./AbsenceLimitSetting";
import GradingSystemSetting from "./GradingSystemSetting";
import HolidaysSection from "./HolidaysSection";
import WhatsappSection from "./WhatsappSection";
import { pageCardSx } from "./schoolSettings.logic";
import AttendanceLocationSection from "./sections/AttendanceLocationSection";
import LocalNationalitiesSection from "./sections/LocalNationalitiesSection";
import PassingGradeSection from "./sections/PassingGradeSection";
import WorkScheduleSection from "./sections/WorkScheduleSection";
import { useSchoolSettings } from "./useSchoolSettings";

const SchoolSettings = () => {
  const s = useSchoolSettings();

  if (s.loading) {
    return <Loading />;
  }

  return (
    <Container>
      <GradingSystemSetting canEdit={s.canEditAttendanceSettings} />
      <AbsenceLimitSetting
        canEdit={s.canEditAttendanceSettings}
        field="absenceAlertDays"
        title="حد غياب الطلاب"
      />
      <AbsenceLimitSetting
        canEdit={s.canEditAttendanceSettings}
        field="teacherAbsenceAlertDays"
        title="حد غياب المعلمين"
      />
      <Box
        component="form"
        onSubmit={s.handleSubmit(s.onSubmit)}
        noValidate
        dir="rtl"
        sx={{
          width: "100%",
          maxWidth: 1120,
          mx: "auto",
          pb: 3,
          color: "var(--color-text)",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            ...pageCardSx,
            px: { xs: 1.25, md: 1.6 },
            py: 1.05,
            background:
              "linear-gradient(135deg, rgba(255,252,247,0.99), rgba(251,240,216,0.5))",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            gap={1}
          >
            <Back title="إعدادات المدرسة" />

            <Chip
              icon={<SettingsRounded />}
              label="الإعدادات العامة"
              sx={{
                alignSelf: { xs: "flex-start", sm: "center" },
                height: 31,
                color: "var(--color-gold-dark)",
                backgroundColor: "var(--color-gold-soft)",
                border: "1px solid rgba(211,164,79,0.22)",
                fontSize: "10.5px",
                fontWeight: 800,
              }}
            />
          </Stack>
        </Paper>

        {s.loadError ? (
          <Alert
            severity="warning"
            icon={<WarningAmberRounded />}
            sx={{
              mt: 1,
              py: 0.25,
              border: "1px solid rgba(211,164,79,0.25)",
              borderRadius: "14px",
              backgroundColor: "rgba(251,240,216,0.7)",
              color: "var(--color-navy-deep)",
              fontSize: "10.5px",
              fontWeight: 700,
              "& .MuiAlert-icon": { color: "var(--color-gold-dark)" },
            }}
          >
            {s.loadError}
          </Alert>
        ) : null}

        {!s.canEditAttendanceSettings ? (
          <Alert
            severity="info"
            sx={{
              mt: 1,
              py: 0.25,
              borderRadius: "14px",
              fontSize: "10.5px",
              fontWeight: 700,
            }}
          >
            إعدادات الحضور والموقع والجدول الأسبوعي يعدّلها مالك المدرسة ومدير
            المدرسة فقط، وتظهر لك للاطلاع.
          </Alert>
        ) : null}

        <Paper
          elevation={0}
          sx={{
            ...pageCardSx,
            mt: 1,
            overflow: "hidden",
          }}
        >
          <PassingGradeSection
            register={s.register}
            errors={s.errors}
            currentValue={s.currentValue}
            savedPassingGrade={s.savedSettings.defaultPassingGrade}
            hasChanges={s.hasChanges}
            onUpdateGrade={s.updateGradeValue}
          />

          <AttendanceLocationSection
            canEditAttendanceSettings={s.canEditAttendanceSettings}
            currentLocationIsValid={s.currentLocationIsValid}
            currentLocationLat={s.currentLocationLat}
            currentLocationLng={s.currentLocationLng}
            currentRadius={s.currentRadius}
            currentTimezone={s.currentTimezone}
            currentNetworkIps={s.currentNetworkIps}
            newIp={s.newIp}
            saving={s.saving}
            locating={s.locating}
            detectingIp={s.detectingIp}
            onSetFieldValue={s.setValue}
            onUseMyLocation={s.handleUseMyLocation}
            onDetectIp={s.handleDetectIp}
            onNewIpChange={s.setNewIp}
            onAddManualIp={s.addManualIp}
            onRemoveNetworkIp={s.removeNetworkIp}
          />

          <Divider sx={{ borderColor: "rgba(36,74,112,0.07)" }} />

          <WorkScheduleSection
            canEditAttendanceSettings={s.canEditAttendanceSettings}
            currentWorkSchedule={s.currentWorkSchedule}
            weeklySlots={s.weeklySlots}
            workingDaysCount={s.workingDaysCount}
            saving={s.saving}
            onUpdateDay={s.updateWorkScheduleDay}
          />

          <Divider sx={{ borderColor: "rgba(36,74,112,0.07)" }} />

          {/* Straight after the week, because it is the same question asked
              about the dates the week cannot answer for: the schedule says
              which weekdays are worked, this says which of them are not. */}
          <HolidaysSection canEdit={s.canEditAttendanceSettings} />

          {/* Whoever scans this code decides which number every parent
              receives their child's password from, so it is the owner's and
              the director's to do — the same pair who own the rest of this
              page. */}
          {s.canEditAttendanceSettings && <WhatsappSection />}

          <LocalNationalitiesSection
            nationalitiesError={s.nationalitiesError}
            nationalitiesLoading={s.nationalitiesLoading}
            nationalityOptions={s.nationalityOptions}
            selectedNationalityOptions={s.selectedNationalityOptions}
            currentLocalNationalities={s.currentLocalNationalities}
            saving={s.saving}
            onUpdateLocalNationalities={s.updateLocalNationalities}
          />

          <Divider sx={{ borderColor: "rgba(36,74,112,0.07)" }} />

          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="flex-start"
            gap={0.8}
            sx={{
              px: { xs: 1.35, md: 1.8 },
              py: 1.15,
              backgroundColor: "rgba(36,74,112,0.018)",
            }}
          >
            {s.settingsPermissions.edit && (
              <Button
                type="submit"
                disabled={s.saving || !s.hasChanges}
                variant="contained"
                startIcon={
                  s.saving ? (
                    <CircularProgress size={15} color="inherit" />
                  ) : (
                    <SaveRounded />
                  )
                }
                sx={{
                  width: { xs: "100%", sm: 190 },
                  minHeight: 42,
                  borderRadius: "11px",
                  color: "var(--color-white)",
                  background:
                    "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  boxShadow: "0 8px 18px rgba(36,74,112,0.16)",
                  "& .MuiButton-startIcon": {
                    marginLeft: "6px",
                    marginRight: 0,
                  },
                }}
              >
                {s.saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
              </Button>
            )}

            <Button
              type="button"
              onClick={s.handleReset}
              disabled={s.saving || !s.hasChanges}
              variant="outlined"
              startIcon={<RestartAltRounded />}
              sx={{
                width: { xs: "100%", sm: 145 },
                minHeight: 42,
                borderRadius: "11px",
                color: "var(--color-navy)",
                borderColor: "rgba(36,74,112,0.18)",
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "none",
                "& .MuiButton-startIcon": {
                  marginLeft: "6px",
                  marginRight: 0,
                },
              }}
            >
              إلغاء التغييرات
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
};

export { SchoolSettings };
export default SchoolSettings;
