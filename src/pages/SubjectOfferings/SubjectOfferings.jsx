import {
  AddRounded,
  CalendarMonthRounded,
  ContentCopyRounded,
  MenuBookRounded,
  RefreshRounded,
  SchoolRounded,
  SearchRounded,
  UploadFileRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import Container from "@/components/Container/Container";
import { COLORS } from "./subjectOfferings.logic";
import { useSubjectOfferings } from "./useSubjectOfferings";
import {
  SubjectOfferingDialog,
  TeachingPlanImportDialog,
} from "./sections/SubjectOfferingsDialogs";
import SubjectOfferingsList, {
  StatCard,
} from "./sections/SubjectOfferingsList";

const SubjectOfferings = () => {
  const {
    permissions,
    isMinistryGrading,
    navigate,
    loadingInitial,
    loadingOfferings,
    saving,
    savingPlan,
    deletingId,
    dialogOpen,
    setDialogOpen,
    importPlanOpen,
    setImportPlanOpen,
    error,
    academicYears,
    activeYear,
    terms,
    subjects,
    gradeLevels,
    planDraft,
    preferenceDraft,
    assessmentDraft,
    slotsPerWeek,
    capacityByGrade,
    selectedYearId,
    selectedTermId,
    setSelectedTermId,
    selectedGradeId,
    setSelectedGradeId,
    search,
    setSearch,
    visibleOfferings,
    changedPlanEntries,
    hasInvalidPlanValue,
    gradePlanTotals,
    statistics,
    dialogDefaults,
    loadInitial,
    loadOfferings,
    updateAssessment,
    updatePlanValue,
    updatePreference,
    savePlan,
    changeYear,
    createOffering,
    removeOffering,
    copyFromPreviousYear,
    handlePlanImported,
  } = useSubjectOfferings();

  return (
    <Container>
      <Box dir="rtl" sx={{ pb: 4 }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.7, md: 2.1 },
            border: "1px solid rgba(36,74,112,.08)",
            borderRadius: "18px",
            background:
              "linear-gradient(135deg,rgba(255,252,247,.98),rgba(251,240,216,.44))",
            boxShadow: "0 10px 24px rgba(18,47,77,.06)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.2}
          >
            <Stack direction="row" alignItems="center" gap={1}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  display: "grid",
                  placeItems: "center",
                  color: COLORS.gold,
                  backgroundColor: COLORS.goldSoft,
                  borderRadius: "12px",
                  flexShrink: 0,
                }}
              >
                <MenuBookRounded />
              </Box>

              <Box>
                <Typography
                  component="h1"
                  sx={{
                    color: COLORS.navy,
                    fontSize: { xs: "21px", md: "25px" },
                    fontWeight: 800,
                    lineHeight: 1.2,
                  }}
                >
                  عروض المواد
                </Typography>
                <Typography
                  sx={{ mt: 0.35, color: COLORS.muted, fontSize: "10px" }}
                >
                  اربط مواد المدرسة بالصفوف الدراسية والترم المناسب
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              gap={0.8}
              alignItems={{ xs: "stretch", sm: "center" }}
              flexWrap="wrap"
            >
              {permissions.add && (
                <Button
                  variant="outlined"
                  startIcon={<UploadFileRounded />}
                  onClick={() => setImportPlanOpen(true)}
                  disabled={!selectedTermId || !gradeLevels.length}
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    borderColor: "rgba(183,132,48,.42)",
                    color: COLORS.gold,
                    fontWeight: 800,
                    bgcolor: "rgba(251,240,216,.34)",
                    whiteSpace: "nowrap",
                    "&:hover": {
                      borderColor: COLORS.gold,
                      bgcolor: COLORS.goldSoft,
                    },
                  }}
                >
                  استيراد خطة المواد
                </Button>
              )}

              {permissions.add && (
                <Button
                  variant="outlined"
                  startIcon={<ContentCopyRounded />}
                  onClick={copyFromPreviousYear}
                  disabled={saving || academicYears.length < 2}
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    borderColor: "#d7dde3",
                    color: COLORS.navy,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  نسخ من سنة سابقة
                </Button>
              )}

              {permissions.add && (
                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  onClick={() => setDialogOpen(true)}
                  disabled={
                    !terms.length || !subjects.length || !gradeLevels.length
                  }
                  sx={{
                    minHeight: 40,
                    borderRadius: "11px",
                    bgcolor: COLORS.navy,
                    fontWeight: 800,
                    boxShadow: "none",
                    whiteSpace: "nowrap",
                    "&:hover": { bgcolor: COLORS.navy2, boxShadow: "none" },
                  }}
                >
                  إضافة عرض مادة
                </Button>
              )}

              <Button
                variant="text"
                onClick={() => navigate(-1)}
                sx={{ color: COLORS.muted, minWidth: 54, fontWeight: 800 }}
              >
                رجوع
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {error ? (
          <Alert
            severity="warning"
            action={
              <Button color="inherit" size="small" onClick={loadInitial}>
                إعادة المحاولة
              </Button>
            }
            sx={{ mt: 1.25, borderRadius: "14px" }}
          >
            {error}
          </Alert>
        ) : null}

        <Box
          sx={{
            mt: 1.25,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(3,minmax(0,1fr))",
            },
            gap: 1,
          }}
        >
          <StatCard
            icon={<MenuBookRounded />}
            label="إجمالي العروض"
            value={statistics.total}
            helper="العروض المسجلة في الترم المحدد"
          />
          <StatCard
            icon={<SchoolRounded />}
            label="الصفوف المرتبطة"
            value={statistics.grades}
            helper="صفوف لديها مواد مفعلة"
            tone="green"
          />
          <StatCard
            icon={<CalendarMonthRounded />}
            label="المواد المفعلة"
            value={statistics.subjects}
            helper={activeYear?.label || "السنة الدراسية الحالية"}
            tone="gold"
          />
        </Box>

        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            p: 1.2,
            border: `1px solid ${COLORS.border}`,
            borderRadius: "16px",
            backgroundColor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "minmax(260px,2fr) repeat(3,minmax(155px,1fr)) 42px",
              },
              gap: 0.8,
              alignItems: "center",
            }}
          >
            <TextField
              fullWidth
              size="small"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ابحث باسم المادة أو الصف"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded sx={{ color: "#8b98a4" }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "11px",
                  bgcolor: "#fff",
                },
              }}
            />

            <FormControl fullWidth size="small">
              <InputLabel>السنة الدراسية</InputLabel>
              <Select
                value={selectedYearId}
                label="السنة الدراسية"
                onChange={(event) => changeYear(event.target.value)}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                {academicYears.map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                    {year.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>الترم</InputLabel>
              <Select
                value={selectedTermId}
                label="الترم"
                onChange={(event) => {
                  setSelectedTermId(event.target.value);
                  setSelectedGradeId("");
                }}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                {terms.map((term) => (
                  <MenuItem key={term._id} value={term._id}>
                    {term.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>الصف الدراسي</InputLabel>
              <Select
                value={selectedGradeId}
                label="الصف الدراسي"
                onChange={(event) => setSelectedGradeId(event.target.value)}
                sx={{ borderRadius: "11px", bgcolor: "#fff" }}
              >
                <MenuItem value="">كل الصفوف</MenuItem>
                {gradeLevels.map((grade) => (
                  <MenuItem key={grade._id} value={grade._id}>
                    {grade.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Tooltip title="تحديث البيانات">
              <span>
                <IconButton
                  onClick={loadOfferings}
                  disabled={loadingOfferings || !selectedTermId}
                  sx={{
                    width: 40,
                    height: 40,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "11px",
                    bgcolor: "#fff",
                  }}
                >
                  <RefreshRounded />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Paper>

        <SubjectOfferingsList
          loadingInitial={loadingInitial}
          loadingOfferings={loadingOfferings}
          selectedTermId={selectedTermId}
          selectedGradeId={selectedGradeId}
          search={search}
          terms={terms}
          visibleOfferings={visibleOfferings}
          changedPlanEntries={changedPlanEntries}
          hasInvalidPlanValue={hasInvalidPlanValue}
          gradePlanTotals={gradePlanTotals}
          capacityByGrade={capacityByGrade}
          slotsPerWeek={slotsPerWeek}
          planDraft={planDraft}
          preferenceDraft={preferenceDraft}
          assessmentDraft={assessmentDraft}
          isMinistryGrading={isMinistryGrading}
          permissions={permissions}
          savingPlan={savingPlan}
          deletingId={deletingId}
          onNavigateLectures={() => navigate("/school/lectures")}
          onSavePlan={savePlan}
          onOpenAddDialog={() => setDialogOpen(true)}
          onUpdatePlanValue={updatePlanValue}
          onUpdatePreference={updatePreference}
          onUpdateAssessment={updateAssessment}
          onRemoveOffering={removeOffering}
        />

        <TeachingPlanImportDialog
          open={importPlanOpen}
          termId={selectedTermId}
          initialGradeId={selectedGradeId}
          gradeLevels={gradeLevels}
          onClose={() => setImportPlanOpen(false)}
          onImported={handlePlanImported}
        />

        <SubjectOfferingDialog
          open={dialogOpen}
          loading={saving}
          subjects={subjects}
          gradeLevels={gradeLevels}
          terms={terms}
          initialValues={dialogDefaults}
          onClose={() => setDialogOpen(false)}
          onSubmit={createOffering}
        />
      </Box>
    </Container>
  );
};

export default SubjectOfferings;
