import { HistoryRounded, RefreshRounded } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import { DAY_NAMES, toDateInput } from "@/APIs/school/duty";
import AppContainer from "@/components/Container/Container";
import {
  CoveredCard,
  Section,
  SummaryRow,
  UncoveredCard,
} from "./sections/CoverageCards";
import {
  CancelPlannedDialog,
  PickSubstituteDialog,
  PlannedAbsenceDialog,
  SupervisorHistoryDialog,
  SupervisorsDialog,
} from "./sections/CoverageDialogs";
import { useCoverageBoard } from "./useCoverageBoard";

/**
 * لوحة الاحتياطي — مين غايب النهارده، وحصصه راحت لمين.
 *
 * الشغل اللي الشاشة دي بتشيله عن المدير إنها بتقول **مين فاضي** في كل خانة.
 * من غيرها لازم يفتح جدول كل معلم ويقارن بإيده.
 */
const CoverageBoard = () => {
  const cb = useCoverageBoard();

  return (
    <AppContainer>
      <Box
        dir="rtl"
        sx={{
          width: "100%",
          minWidth: 0,
          pb: 4,
          color: "var(--color-text)",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            mb: 1.25,
            px: { xs: 1.5, md: 2.4 },
            py: 1.6,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "18px",
            background:
              "linear-gradient(135deg, rgba(255,252,247,0.98), rgba(251,240,216,0.42))",
            boxShadow: "0 10px 24px rgba(18,47,77,0.06)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "center" }}
            justifyContent="space-between"
            gap={1.5}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={0.8}>
                <Typography
                  component="h1"
                  sx={{
                    color: "var(--color-navy-deep)",
                    fontSize: { xs: "21px", md: "25px" },
                    fontWeight: 800,
                  }}
                >
                  {cb.board?.isFuture
                    ? `تحضير الاحتياط ليوم ${DAY_NAMES[cb.board.dayOfWeek] || ""} ${cb.date}`
                    : "الانتظار والمناوبة"}
                </Typography>
                <Chip
                  size="small"
                  label={cb.stats.needCover ?? 0}
                  sx={{
                    color: "var(--color-gold-dark)",
                    backgroundColor: "var(--color-gold-soft)",
                    fontWeight: 800,
                  }}
                />
              </Stack>
              <Typography
                sx={{
                  mt: 0.45,
                  color: "var(--color-muted)",
                  fontSize: "11px",
                }}
              >
                {cb.board?.isFuture
                  ? "لم يسجّل أحد حضوره لهذا اليوم بعد؛ تظهر هنا حصص الغياب المسبق فقط."
                  : "تابع الغياب ووزّع حصص الاحتياط وحدد مناوبة اليوم."}
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              gap={1}
            >
              <TextField
                type="date"
                size="small"
                label="اليوم"
                value={cb.date}
                onChange={(event) => cb.setDate(event.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: { sm: 170 } }}
              />
              <Button disabled={cb.busy} onClick={() => cb.setDate(toDateInput())}>
                اليوم
              </Button>
              <Button disabled={cb.busy} onClick={cb.nextWorkingDay}>
                الغد
              </Button>
              <Button
                variant="contained"
                disabled={cb.busy || cb.loading || cb.board?.isWorkingDay === false}
                onClick={() =>
                  cb.setPlanned({
                    teacherId: "",
                    date: cb.date,
                    dateTo: cb.date,
                    reason: "",
                  })
                }
              >
                تسجيل غياب مسبق
              </Button>
              <Tooltip title="تحديث">
                <span>
                  <IconButton
                    onClick={() => cb.load()}
                    disabled={cb.loading}
                    sx={{
                      width: 40,
                      height: 40,
                      border: "1px solid rgba(36,74,112,0.10)",
                      borderRadius: "11px",
                    }}
                  >
                    <RefreshRounded />
                  </IconButton>
                </span>
              </Tooltip>
              <Button
                variant="outlined"
                size="small"
                startIcon={<HistoryRounded />}
                onClick={cb.openSupervisorHistory}
                sx={{ minHeight: 40, borderRadius: "11px", fontWeight: 800 }}
              >
                سجل المناوبات
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {cb.loading ? (
          <Paper
            elevation={0}
            sx={{
              minHeight: 280,
              display: "grid",
              placeItems: "center",
              border: "1px solid rgba(36,74,112,0.08)",
              borderRadius: "18px",
              bgcolor: "var(--color-cream)",
            }}
          >
            <CircularProgress />
          </Paper>
        ) : !cb.board ? null : cb.board.isWorkingDay === false ? (
          <Paper sx={{ p: 3 }}>لا دوام في هذا اليوم</Paper>
        ) : (
          <>
            {!!cb.board.plannedAbsences?.length && (
              <Paper sx={{ p: 2, mb: 2 }}>
                <Typography fontWeight={800}>الغائبون مسبقًا</Typography>
                {cb.board.plannedAbsences.map((row, i) => (
                  <Stack
                    key={row.leaveRequestId || row._id || i}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Box>
                      <Typography>{row.teacherName || row.name}</Typography>
                      <Typography variant="body2">{row.reason}</Typography>
                    </Box>
                    <Button
                      color="error"
                      disabled={cb.busy}
                      onClick={() => cb.setCancelPlanned(row)}
                    >
                      إلغاء
                    </Button>
                  </Stack>
                ))}
              </Paper>
            )}

            <SummaryRow
              board={cb.board}
              stats={cb.stats}
              coveredRatio={cb.coveredRatio}
              onEditSupervisors={() => cb.setSupervisorDialog(true)}
            />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "1fr 1fr" },
                gap: 1.25,
              }}
            >
              <Section
                title=" بديل"
                count={cb.board.uncovered?.length ?? 0}
                emptyText="لا توجد حصة محتاجة بديل"
              >
                {(cb.board.uncovered ?? []).map((item) => (
                  <UncoveredCard
                    key={item.lectureId}
                    item={item}
                    busy={cb.busy}
                    onPick={() => cb.setTarget(item)}
                  />
                ))}
              </Section>

              <Section
                title="تمت التغطيه"
                count={cb.board.covered?.length ?? 0}
                emptyText="لا يوجد تكليفات."
              >
                {(cb.board.covered ?? []).map((item) => (
                  <CoveredCard
                    key={item.lectureId}
                    item={item}
                    busy={cb.busy}
                    onRemove={() => cb.handleRemove(item.substitutionId)}
                  />
                ))}
              </Section>
            </Box>
          </>
        )}

        <PlannedAbsenceDialog
          planned={cb.planned}
          busy={cb.busy}
          teachers={cb.teachers}
          onChange={cb.setPlanned}
          onClose={() => cb.setPlanned(null)}
          onSave={cb.savePlanned}
        />

        <CancelPlannedDialog
          cancelPlanned={cb.cancelPlanned}
          busy={cb.busy}
          onClose={() => cb.setCancelPlanned(null)}
          onRemove={cb.removePlanned}
        />

        <PickSubstituteDialog
          target={cb.target}
          busy={cb.busy}
          onClose={() => cb.setTarget(null)}
          onPick={cb.handleAssign}
        />

        <SupervisorsDialog
          open={cb.supervisorDialog}
          busy={cb.busy}
          teachers={cb.teachers}
          value={cb.supervisorIds}
          onChange={cb.setSupervisorIds}
          notes={cb.supervisorNotes}
          onNotesChange={cb.setSupervisorNotes}
          onClose={() => cb.setSupervisorDialog(false)}
          onSave={cb.handleSaveSupervisors}
        />

        <SupervisorHistoryDialog
          open={cb.historyOpen}
          loading={cb.historyLoading}
          rows={cb.historyRows}
          from={cb.historyFrom}
          to={cb.historyTo}
          onFromChange={cb.setHistoryFrom}
          onToChange={cb.setHistoryTo}
          onRefresh={cb.loadSupervisorHistory}
          onClose={() => cb.setHistoryOpen(false)}
        />
      </Box>
    </AppContainer>
  );
};

export default CoverageBoard;
