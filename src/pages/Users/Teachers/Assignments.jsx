import {
  AddRounded,
  AssignmentIndRounded,
  RefreshRounded,
  UploadFileRounded,
} from "@mui/icons-material";
import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";

import Container from "@/components/Container/Container";
import { COLORS } from "./assignments.logic";
import AssignmentDialog from "./sections/AssignmentDialog";
import AssignmentImportDialog from "./sections/AssignmentImportDialog";
import AssignmentsTable from "./sections/AssignmentsTable";
import { useTeacherAssignments } from "./useTeacherAssignments";

const Assignments = () => {
  const vm = useTeacherAssignments();

  return (
    <Container>
      <Box dir="rtl" sx={{ width: "100%", py: { xs: 1.5, md: 2.5 } }}>
        <Box sx={{ width: "100%", maxWidth: 1280, mx: "auto" }}>
          <Paper
            elevation={0}
            sx={{
              px: { xs: 1.6, md: 2.2 },
              py: 1.6,
              mb: 1.5,
              border: `1px solid ${COLORS.border}`,
              borderRadius: "18px",
              bgcolor: "#fff",
            }}
          >
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", md: "center" }}
              gap={1.3}
            >
              <Stack direction="row" alignItems="center" gap={1}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "12px",
                    bgcolor: COLORS.goldSoft,
                    color: COLORS.gold,
                    flexShrink: 0,
                  }}
                >
                  <AssignmentIndRounded />
                </Box>

                <Box>
                  <Typography
                    component="h1"
                    sx={{
                      color: COLORS.navy,
                      fontSize: { xs: 20, md: 24 },
                      fontWeight: 900,
                    }}
                  >
                    إسنادات المعلمين
                  </Typography>

                  <Typography
                    sx={{ mt: 0.15, color: COLORS.muted, fontSize: 10 }}
                  >
                    اربط المعلم بعرض المادة لكل الصف أو لفصل محدد.
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" gap={1} flexWrap="wrap">
                <Button
                  variant="outlined"
                  startIcon={<RefreshRounded />}
                  onClick={() => vm.loadPage(vm.selectedTermId)}
                  disabled={vm.loading}
                  sx={{
                    borderRadius: "11px",
                    borderColor: COLORS.border,
                    color: COLORS.navy,
                    fontWeight: 800,
                  }}
                >
                  تحديث
                </Button>

                <Button
                  variant="outlined"
                  startIcon={<UploadFileRounded />}
                  onClick={() => vm.setImportDialogOpen(true)}
                  disabled={vm.loading || !vm.selectedTermId}
                  sx={{
                    borderRadius: "11px",
                    borderColor: "rgba(183,132,48,0.42)",
                    color: COLORS.gold,
                    fontWeight: 800,
                    bgcolor: "rgba(251,240,216,0.34)",
                    "&:hover": {
                      borderColor: COLORS.gold,
                      bgcolor: COLORS.goldSoft,
                    },
                  }}
                >
                  استيراد الإسنادات
                </Button>

                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  onClick={() => vm.setDialogOpen(true)}
                  disabled={
                    vm.loading || !vm.teachers.length || !vm.offerings.length
                  }
                  sx={{
                    borderRadius: "11px",
                    bgcolor: COLORS.navy,
                    fontWeight: 800,
                    boxShadow: "none",
                    "&:hover": { bgcolor: COLORS.navy2, boxShadow: "none" },
                  }}
                >
                  إضافة إسناد
                </Button>
              </Stack>
            </Stack>
          </Paper>

          {vm.error ? (
            <Alert severity="warning" sx={{ mb: 1.5, borderRadius: "13px" }}>
              {vm.error}
            </Alert>
          ) : null}

          <AssignmentsTable
            statistics={vm.statistics}
            terms={vm.terms}
            selectedTermId={vm.selectedTermId}
            loading={vm.loading}
            search={vm.search}
            visibleAssignments={vm.visibleAssignments}
            teachersCount={vm.teachers.length}
            offeringsCount={vm.offerings.length}
            deletingId={vm.deletingId}
            onTermChange={vm.handleTermChange}
            onSearchChange={vm.setSearch}
            onOpenCreate={() => vm.setDialogOpen(true)}
            onRemove={vm.removeAssignment}
          />
        </Box>

        <AssignmentImportDialog
          open={vm.importDialogOpen}
          termId={vm.selectedTermId}
          onClose={() => vm.setImportDialogOpen(false)}
          onImported={vm.handleImported}
        />

        <AssignmentDialog
          open={vm.dialogOpen}
          loading={vm.savingAssignment}
          teachers={vm.teachers}
          offerings={vm.offerings}
          classes={vm.classes}
          terms={vm.terms}
          assignments={vm.termAssignments}
          selectedTermId={vm.selectedTermId}
          onClose={() => vm.setDialogOpen(false)}
          onSubmit={vm.createAssignment}
        />
      </Box>
    </Container>
  );
};

export default Assignments;
