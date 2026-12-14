import { getRoleLabel } from "@/shared/auth/roleLabels";
import { useMemo } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { AssessmentRounded, RefreshRounded } from "@mui/icons-material";
import {
  computeStaffSummaryTotals,
  formatMinutes,
  getStaffId,
  getStaffName,
  normalizeId,
  pageCardSx,
  roleLabel,
} from "../attendanceAdmin.logic";
import { colorTokens } from "../../../../utils/theme/colorTokens.js";

export default function StaffSummarySection({
  staffMembers,
  summaryLoading,
  summaryLoaded,
  summaryRows,
  summaryTotalStaff,
  summaryWorkingDays,
  summaryRange,
  setSummaryRange,
  onLoadSummary,
  onOpenAbsenceDays,
}) {
  const summaryTotals = useMemo(
    () => computeStaffSummaryTotals(summaryRows),
    [summaryRows]
  );

  return (
    <Stack spacing={1.5}>
      <Paper elevation={0} sx={{ ...pageCardSx, p: { xs: 1.5, md: 2 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="space-between"
          gap={1.2}
        >
          <Box>
            <Typography sx={{ color: "#122F4D", fontSize: 16, fontWeight: 900 }}>
              تقرير حضور الموظفين
            </Typography>
            <Typography sx={{ mt: 0.25, color: "#708198", fontSize: 10 }}>
              ملخص الحضور والغياب والتأخير والخروج المبكر وساعات العمل خلال فترة محددة.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            onClick={onLoadSummary}
            disabled={summaryLoading}
            startIcon={
              summaryLoading ? <CircularProgress size={15} /> : <RefreshRounded />
            }
            sx={{ borderRadius: "11px" }}
          >
            {summaryLoading ? "جارٍ تحميل التقرير" : "تحديث التقرير"}
          </Button>
        </Stack>

        <Box
          sx={{
            mt: 1.5,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
              lg: "1fr 1fr 1.25fr 1fr auto",
            },
            gap: 1,
            alignItems: "center",
          }}
        >
          <TextField
            type="date"
            label="من تاريخ"
            value={summaryRange.dateFrom}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                dateFrom: event.target.value,
              }))
            }
            InputLabelProps={{ shrink: true }}
            size="small"
            fullWidth
          />

          <TextField
            type="date"
            label="إلى تاريخ"
            value={summaryRange.dateTo}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                dateTo: event.target.value,
              }))
            }
            InputLabelProps={{ shrink: true }}
            size="small"
            fullWidth
          />

          <TextField
            select
            label="الإداري / المشرف"
            value={summaryRange.staffId}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                staffId: event.target.value,
              }))
            }
            size="small"
            fullWidth
          >
            <MenuItem value="">كل الموظفين</MenuItem>
            {staffMembers.map((member, index) => (
              <MenuItem
                key={getStaffId(member) || index}
                value={getStaffId(member)}
              >
                {getStaffName(member)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="الدور"
            value={summaryRange.role}
            onChange={(event) =>
              setSummaryRange((current) => ({
                ...current,
                role: event.target.value,
              }))
            }
            size="small"
            fullWidth
          >
            <MenuItem value="">كل الأدوار</MenuItem>
            <MenuItem value="MANAGER">{getRoleLabel("MANAGER")}</MenuItem>
            <MenuItem value="SUPERVISOR">{getRoleLabel("SUPERVISOR")}</MenuItem>
            <MenuItem value="STAFF">موظف خدمات</MenuItem>
          </TextField>

          <Button
            variant="contained"
            onClick={onLoadSummary}
            disabled={summaryLoading}
            startIcon={
              summaryLoading ? (
                <CircularProgress size={15} color="inherit" />
              ) : (
                <AssessmentRounded />
              )
            }
            sx={{
              minHeight: 40,
              px: 2.2,
              color: "#122F4D",
              backgroundColor: "#F2D792",
              boxShadow: "none",
              borderRadius: "11px",
              fontWeight: 900,
              "&:hover": {
                backgroundColor: "#E8C96F",
                boxShadow: "none",
              },
            }}
          >
            عرض التقرير
          </Button>
        </Box>
      </Paper>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr 1fr",
            lg: "repeat(6,minmax(0,1fr))",
          },
          gap: 1,
        }}
      >
        {[
          ["الموظفين في التقرير", summaryTotalStaff],
          ["أيام العمل بالفترة", summaryWorkingDays],
          [
            "إجمالي أيام الغياب",
            `غياب ${summaryTotals.daysAbsent} (منها ${summaryTotals.daysExcused} بعذر)`,
          ],
          ["أيام الحضور", summaryTotals.daysPresent],
          ["أيام التأخير", summaryTotals.daysLate],
          ["بدون انصراف", summaryTotals.daysMissingCheckOut],
        ].map(([label, value]) => (
          <Paper
            key={label}
            elevation={0}
            sx={{
              ...pageCardSx,
              p: 1.35,
              backgroundColor: "#fff",
            }}
          >
            <Typography sx={{ color: "#708198", fontSize: 9, fontWeight: 800 }}>
              {label}
            </Typography>
            <Typography
              sx={{
                mt: 0.25,
                color: "#122F4D",
                fontSize: 20,
                fontWeight: 900,
              }}
            >
              {value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Alert severity="info" sx={{ borderRadius: "14px" }}>
        {"\"غير مقاس\""} لا يعني أن الإداري / المشرف حضر أو انصرف في الموعد؛ بل يعني أن جدول
        المدرسة لم يكن يحتوي على وقت بداية أو نهاية يمكن القياس عليه في ذلك اليوم.
      </Alert>

      <Paper elevation={0} sx={{ ...pageCardSx, overflow: "hidden" }}>
        {summaryLoading ? (
          <Box sx={{ minHeight: 320, display: "grid", placeItems: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 1480 }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: "rgba(36,74,112,.035)" }}>
                  <TableCell align="right">الموظف</TableCell>
                  <TableCell align="center">الحالة</TableCell>
                  <TableCell align="center">الغياب / أيام العمل</TableCell>
                  <TableCell align="center">أيام الحضور</TableCell>
                  <TableCell align="center">أيام التأخير</TableCell>
                  <TableCell align="center">إجمالي التأخير</TableCell>
                  <TableCell align="center">الخروج المبكر</TableCell>
                  <TableCell align="center">إجمالي الخروج المبكر</TableCell>
                  <TableCell align="right">العمل / المتوقع</TableCell>
                  <TableCell align="center">بدون انصراف</TableCell>
                  <TableCell align="center">تأخير غير مقاس</TableCell>
                  <TableCell align="center">خروج غير مقاس</TableCell>
                  <TableCell align="center">دوام في إجازة</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {!summaryLoaded ? (
                  <TableRow>
                    <TableCell colSpan={13} align="center" sx={{ py: 7, color: "#708198" }}>
                      اختر الفترة ثم اضغط «عرض التقرير».
                    </TableCell>
                  </TableRow>
                ) : !summaryRows.length ? (
                  <TableRow>
                    <TableCell colSpan={13} align="center" sx={{ py: 7, color: "#708198" }}>
                      لا توجد بيانات حضور في الفترة المحددة.
                    </TableCell>
                  </TableRow>
                ) : (
                  summaryRows.map((row, index) => (
                    <TableRow
                      key={normalizeId(row?.staffId) || `${row?.name || "staff"}-${index}`}
                      hover
                    >
                      <TableCell align="right">
                        <Typography sx={{ color: "#122F4D", fontSize: 11, fontWeight: 900 }}>
                          {row?.name || "إداري / مشرف"}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={roleLabel(row?.role, row?.jobLabel)}
                          sx={{
                            color: colorTokens.navy,
                            backgroundColor: "rgba(36,74,112,.08)",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      <TableCell align="center">
                        <Typography
                          {...(Number(row?.daysAbsent) > 0 && Array.isArray(row?.absentDates)
                            ? {
                                role: "button",
                                tabIndex: 0,
                                title: "عرض أيام الغياب",
                                onClick: () =>
                                  onOpenAbsenceDays({
                                    name: row?.name || "",
                                    dates: row.absentDates,
                                  }),
                                onKeyDown: (e) => {
                                  if (e.key === "Enter") {
                                    onOpenAbsenceDays({
                                      name: row?.name || "",
                                      dates: row.absentDates,
                                    });
                                  }
                                },
                              }
                            : {})}
                          sx={{
                            fontSize: 10.5,
                            fontWeight: 900,
                            whiteSpace: "nowrap",
                            ...(Number(row?.daysAbsent) > 0 && Array.isArray(row?.absentDates)
                              ? {
                                  cursor: "pointer",
                                  textDecoration: "underline",
                                  color: "#A44343",
                                }
                              : {}),
                          }}
                        >
                          غياب {Number(row?.daysAbsent) || 0}
                          {(Number(row?.daysExcused) || 0) > 0
                            ? ` (منها ${Number(row?.daysExcused) || 0} بعذر)`
                            : ""}
                          {" من "}
                          {Number(row?.workingDays ?? summaryWorkingDays) || 0}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">{Number(row?.daysPresent) || 0}</TableCell>
                      <TableCell align="center">{Number(row?.daysLate) || 0}</TableCell>
                      <TableCell align="center">
                        {formatMinutes(Number(row?.totalLateMinutes) || 0)}
                      </TableCell>
                      <TableCell align="center">{Number(row?.daysLeftEarly) || 0}</TableCell>
                      <TableCell align="center">
                        {formatMinutes(Number(row?.totalEarlyLeaveMinutes) || 0)}
                      </TableCell>

                      <TableCell align="right">
                        <Typography sx={{ fontSize: 9.5, fontWeight: 800, whiteSpace: "nowrap" }}>
                          {formatMinutes(row?.totalWorkMinutes, { duration: true })}
                          {" من "}
                          {formatMinutes(row?.totalExpectedWorkMinutes, { duration: true })}
                          {" متوقعة"}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={Number(row?.daysMissingCheckOut) || 0}
                          sx={{
                            color: Number(row?.daysMissingCheckOut) > 0 ? "#A44343" : "#237449",
                            backgroundColor:
                              Number(row?.daysMissingCheckOut) > 0
                                ? "rgba(201,79,79,.12)"
                                : "rgba(116,201,154,.12)",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      <TableCell align="center">
                        {row?.daysLatenessNotTracked === null ||
                        row?.daysLatenessNotTracked === undefined
                          ? "غير مقاس"
                          : Number(row.daysLatenessNotTracked) || 0}
                      </TableCell>
                      <TableCell align="center">
                        {row?.daysEarlyLeaveNotTracked === null ||
                        row?.daysEarlyLeaveNotTracked === undefined
                          ? "غير مقاس"
                          : Number(row.daysEarlyLeaveNotTracked) || 0}
                      </TableCell>
                      <TableCell align="center">{Number(row?.daysOnDayOff) || 0}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
