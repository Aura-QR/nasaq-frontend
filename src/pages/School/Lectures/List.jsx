import {
  AutoAwesomeRounded,
  CalendarMonthRounded,
  FileDownloadOutlined,
  GroupsRounded,
  MenuBookRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { CSVLink } from "react-csv";

import Container from "@/components/Container/Container";
import Popup from "@/components/Popup/Popup";
import { getClassLabel, getId } from "./lecturesList.logic";
import {
  AutomationToolsDialog,
  CopyScheduleDialog,
} from "./sections/LecturesDialogs";
import ScheduleGridSection, {
  MiniInfoChip,
} from "./sections/ScheduleGridSection";
import { useLecturesList } from "./useLecturesList";

const List = () => {
  const vm = useLecturesList();

  return (
    <Container>
      <Box
        dir="rtl"
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          pb: 4,
          overflowX: "hidden",
          color: "var(--color-text)",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            mb: 1,
            px: { xs: 1.4, md: 1.8 },
            py: 1.2,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "18px",
            background:
              "linear-gradient(135deg, rgba(255,252,247,0.98), rgba(251,240,216,0.34))",
            boxShadow: "0 8px 20px rgba(18,47,77,0.045)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.1}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  borderRadius: "12px",
                  color: "var(--color-gold-dark)",
                  backgroundColor: "var(--color-gold-soft)",
                  border: "1px solid rgba(211,164,79,0.20)",
                }}
              >
                <CalendarMonthRounded sx={{ fontSize: 22 }} />
              </Box>

              <Box>
                <Typography
                  component="h1"
                  sx={{
                    color: "var(--color-navy-deep)",
                    fontSize: { xs: "20px", md: "24px" },
                    fontWeight: 900,
                    lineHeight: 1.2,
                  }}
                >
                  الجدول الدراسي
                </Typography>

                <Typography
                  sx={{ mt: 0.2, color: "var(--color-muted)", fontSize: "9px" }}
                >
                  اختر الفصل ثم أدر الحصص مباشرة من الجدول، أو استخدم الإنشاء
                  التلقائي عند الحاجة.
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={0.7}
              useFlexGap
              flexWrap="wrap"
              alignItems="center"
            >
              {vm.permissions.add &&
                vm.selectedClassAcademicYearId &&
                vm.termOptions.length > 0 && (
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<AutoAwesomeRounded />}
                    onClick={vm.openCopySchedule}
                    sx={{
                      minHeight: 36,
                      px: 1.25,
                      borderRadius: "10px",
                      color: "var(--color-gold-dark)",
                      backgroundColor: "rgba(255,255,255,0.72)",
                      borderColor: "rgba(211,164,79,0.26)",
                      fontSize: "9px",
                      fontWeight: 800,
                      textTransform: "none",
                      "& .MuiButton-startIcon": {
                        marginLeft: "5px",
                        marginRight: 0,
                      },
                    }}
                  >
                    نسخ الجدول
                  </Button>
                )}

              <Box
                component={CSVLink}
                data={vm.csvData}
                filename="lectures.csv"
                sx={{ display: "inline-flex", textDecoration: "none" }}
              >
                <Button
                  disabled={vm.visibleItems.length === 0}
                  variant="outlined"
                  startIcon={<FileDownloadOutlined />}
                  sx={{
                    minHeight: 36,
                    px: 1.25,
                    borderRadius: "10px",
                    color: "var(--color-navy)",
                    backgroundColor: "rgba(255,255,255,0.72)",
                    borderColor: "rgba(36,74,112,0.14)",
                    fontSize: "9px",
                    fontWeight: 800,
                    textTransform: "none",
                    "& .MuiButton-startIcon": {
                      marginLeft: "5px",
                      marginRight: 0,
                    },
                  }}
                >
                  تصدير
                </Button>
              </Box>
            </Stack>
          </Stack>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            mb: 1,
            p: { xs: 1.1, md: 1.25 },
            overflow: "visible",
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "16px",
            backgroundColor: "#fff",
            boxShadow: "0 6px 16px rgba(18,47,77,0.035)",
          }}
        >
          <Stack spacing={0.9}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              alignItems={{ xs: "stretch", md: "center" }}
              gap={0.9}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    mb: 0.55,
                    color: "var(--color-navy-deep)",
                    fontSize: "9px",
                    fontWeight: 900,
                  }}
                >
                  الفصل الدراسي
                </Typography>

                <TextField
                  select
                  fullWidth
                  size="small"
                  value={vm.safeClassFilter}
                  disabled={vm.classesLoading}
                  onChange={(event) =>
                    vm.handleClassChange(event.target.value || "")
                  }
                  SelectProps={{
                    displayEmpty: true,
                    MenuProps: { PaperProps: { sx: { maxHeight: 320 } } },
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      minHeight: 42,
                      height: 42,
                      backgroundColor: "var(--color-white)",
                      borderRadius: "11px",
                      fontSize: "10px",
                    },
                  }}
                >
                  <MenuItem value="">
                    <em>اختر الفصل لعرض الجدول</em>
                  </MenuItem>

                  {vm.classRows.map((classItem) => {
                    const classId = getId(classItem);
                    return (
                      <MenuItem key={classId} value={classId}>
                        {getClassLabel(classItem)}
                      </MenuItem>
                    );
                  })}
                </TextField>
              </Box>

              {vm.classFilter && vm.selectedTermLabel && (
                <Chip
                  icon={<CalendarMonthRounded />}
                  label={vm.selectedTermLabel}
                  size="small"
                  sx={{
                    alignSelf: { xs: "flex-start", md: "center" },
                    flexShrink: 0,
                    height: 30,
                    color: "var(--color-gold-dark)",
                    backgroundColor: "var(--color-gold-soft)",
                    border: "1px solid rgba(211,164,79,0.14)",
                    fontSize: "8.5px",
                    fontWeight: 900,
                    "& .MuiChip-icon": {
                      color: "var(--color-gold-dark)",
                      fontSize: 14,
                    },
                  }}
                />
              )}

              {vm.permissions.add && (
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={0.7}
                  useFlexGap
                  flexWrap="wrap"
                  sx={{ flexShrink: 0, width: { xs: "100%", md: "auto" } }}
                >
                  <Button
                    type="button"
                    variant="contained"
                    startIcon={<AutoAwesomeRounded />}
                    disabled={!vm.readyForSchedule}
                    onClick={() => vm.openAutomation("current")}
                    sx={{
                      minHeight: 42,
                      px: 1.6,
                      borderRadius: "11px",
                      color: "var(--color-white)",
                      background:
                        "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                      boxShadow: "none",
                      fontSize: "9.5px",
                      fontWeight: 900,
                      textTransform: "none",
                      whiteSpace: "nowrap",
                      "&:hover": { boxShadow: "none" },
                      "& .MuiButton-startIcon": {
                        marginLeft: "6px",
                        marginRight: 0,
                      },
                    }}
                  >
                    إنشاء جدول للفصل
                  </Button>

                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<AutoAwesomeRounded />}
                    disabled={
                      !vm.termId || vm.classesLoading || vm.termsLoading
                    }
                    onClick={() => vm.openAutomation("all")}
                    sx={{
                      minHeight: 42,
                      px: 1.6,
                      borderRadius: "11px",
                      color: "var(--color-gold-dark)",
                      backgroundColor: "rgba(255,255,255,0.72)",
                      borderColor: "rgba(211,164,79,0.42)",
                      boxShadow: "none",
                      fontSize: "9.5px",
                      fontWeight: 900,
                      textTransform: "none",
                      whiteSpace: "nowrap",
                      "&:hover": {
                        borderColor: "var(--color-gold-dark)",
                        backgroundColor: "rgba(251,240,216,0.42)",
                      },
                      "& .MuiButton-startIcon": {
                        marginLeft: "6px",
                        marginRight: 0,
                      },
                    }}
                  >
                    إنشاء جداول كل الفصول
                  </Button>
                </Stack>
              )}
            </Stack>

            {vm.readyForSchedule ? (
              <Stack
                direction="row"
                spacing={0.65}
                useFlexGap
                flexWrap="wrap"
                alignItems="center"
              >
                <Typography
                  sx={{
                    ml: 0.25,
                    color: "var(--color-muted)",
                    fontSize: "8px",
                    fontWeight: 700,
                  }}
                >
                  ملخص الفصل:
                </Typography>
                <MiniInfoChip
                  icon={<CalendarMonthRounded />}
                  label={`${vm.stats.total} حصة`}
                />
                <MiniInfoChip
                  icon={<MenuBookRounded />}
                  label={`${vm.stats.subjects} مواد`}
                />
                <MiniInfoChip
                  icon={<GroupsRounded />}
                  label={`${vm.stats.teachers} معلمين`}
                />
              </Stack>
            ) : (
              <Typography
                sx={{ color: "var(--color-muted)", fontSize: "8px" }}
              >
                اختر الفصل أولًا، وسيتم تحديد الترم المناسب تلقائيًا.
              </Typography>
            )}
          </Stack>
        </Paper>

        <ScheduleGridSection
          selectedClassLabel={vm.selectedClassLabel}
          readyForSchedule={vm.readyForSchedule}
          permissions={vm.permissions}
          classFilter={vm.classFilter}
          termsLoading={vm.termsLoading}
          termId={vm.termId}
          loading={vm.loading}
          visibleSlots={vm.visibleSlots}
          scheduleMap={vm.scheduleMap}
          dayPeriodCounts={vm.dayPeriodCounts}
          effectivePeriodsPerDay={vm.effectivePeriodsPerDay}
          onOpenAutomationCurrent={() => vm.openAutomation("current")}
          onAdd={vm.openAddFromCell}
          onEdit={vm.openEditLecture}
          onDelete={vm.openDeleteLecture}
        />
      </Box>

      <AutomationToolsDialog
        open={vm.automationOpen}
        scope={vm.automationScope}
        termId={vm.termId}
        termLabel={vm.selectedTermLabel}
        classId={vm.classFilter}
        classLabel={vm.selectedClassLabel}
        onClose={() => vm.setAutomationOpen(false)}
        onNavigateToCurriculum={vm.handleNavigateToCurriculum}
        onCommitted={vm.handleAutomationCommitted}
      />

      <CopyScheduleDialog
        open={vm.copyOpen}
        copyLoading={vm.copyLoading}
        copyYears={vm.copyYears}
        copyYearsLoading={vm.copyYearsLoading}
        copySourceYearId={vm.copySourceYearId}
        copySourceTermId={vm.copySourceTermId}
        copySourceTerms={vm.copySourceTerms}
        copySourceTermsLoading={vm.copySourceTermsLoading}
        copyTargetTermId={vm.copyTargetTermId}
        copyResult={vm.copyResult}
        copySummary={vm.copySummary}
        selectedClass={vm.selectedClass}
        selectedClassAcademicYearId={vm.selectedClassAcademicYearId}
        termOptions={vm.termOptions}
        onClose={() => vm.setCopyOpen(false)}
        onSourceYearChange={vm.handleCopySourceYearChange}
        onSourceTermChange={vm.handleCopySourceTermChange}
        onTargetTermChange={vm.handleCopyTargetTermChange}
        onExecuteCopy={vm.handleCopySchedule}
      />

      <Popup
        open={vm.deleteOpen}
        setOpen={vm.setDeleteOpen}
        message="هل أنت متأكد من حذف هذه الحصة؟"
        type="delete"
        fn={vm.handleDeleteLecture}
      />
    </Container>
  );
};

export default List;
