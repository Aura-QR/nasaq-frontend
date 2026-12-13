import {
  Box,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { AccessTimeRounded, HistoryRounded } from "@mui/icons-material";
import {
  formatDate,
  formatMinutes,
  getVerification,
  hasMeasuredValue,
  lateReasonStatusLabel,
  normalizeDate,
  verificationLabel,
} from "./checkIn.logic";

export default function CheckInHistoryTable({
  mode,
  subtitle,
  history,
  displayTime,
}) {
  const isTeacher = mode === "teacher";
  const colSpan = isTeacher ? 10 : 13;

  return (
    <Paper
      elevation={0}
      sx={{
        overflow: "hidden",
        borderRadius: "20px",
        border: "1px solid rgba(36,74,112,.09)",
        boxShadow: "0 12px 28px rgba(18,47,77,.05)",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2 }}>
        <Box>
          <Typography sx={{ color: "#122F4D", fontSize: 15, fontWeight: 900 }}>
            <HistoryRounded sx={{ verticalAlign: "middle", ml: 0.7 }} />
            سجل حضوري
          </Typography>
          <Typography sx={{ mt: 0.2, color: "#708198", fontSize: 10 }}>
            {subtitle}
          </Typography>
        </Box>
        <Chip label={`${history.length} سجل`} size="small" />
      </Stack>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ backgroundColor: "rgba(36,74,112,.035)" }}>
              <TableCell align="right">التاريخ</TableCell>
              <TableCell align="right">الحضور</TableCell>
              <TableCell align="right">الانصراف</TableCell>
              <TableCell align="right">التأخير</TableCell>
              {!isTeacher && (
                <>
                  <TableCell align="right">سبب التأخير</TableCell>
                  <TableCell align="right">قرار العذر</TableCell>
                </>
              )}
              <TableCell align="right">خروج مبكر</TableCell>
              <TableCell align="right">مدة العمل</TableCell>
              <TableCell align="right">الطريقة</TableCell>
              <TableCell align="right">GPS</TableCell>
              <TableCell align="right">الشبكة</TableCell>
              {!isTeacher && <TableCell align="right">تحقق الانصراف</TableCell>}
              <TableCell align="right">المسافة</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!history.length ? (
              <TableRow>
                <TableCell colSpan={colSpan} align="center" sx={{ py: 6, color: "#708198" }}>
                  لا توجد سجلات حضور حتى الآن.
                </TableCell>
              </TableRow>
            ) : (
              history.map((record, index) => {
                const verify = getVerification(record);
                const method = record?.method || "location";
                const id = record?._id || record?.id || index;

                return (
                  <TableRow key={id} hover>
                    <TableCell align="right">{formatDate(normalizeDate(record))}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        <AccessTimeRounded sx={{ fontSize: 16, color: "#708198" }} />
                        <span>{displayTime(record?.checkInAt)}</span>
                      </Stack>
                    </TableCell>
                    <TableCell align="right">{displayTime(record?.checkOutAt)}</TableCell>
                    <TableCell align="right">
                      {hasMeasuredValue(record?.lateMinutes)
                        ? formatMinutes(record.lateMinutes)
                        : isTeacher
                          ? "—"
                          : "غير مقاس"}
                    </TableCell>

                    {!isTeacher && (
                      <>
                        <TableCell align="right" sx={{ minWidth: 180 }}>
                          {record?.lateReason ||
                            (Number(record?.lateMinutes) > 0 ? "لم يُكتب بعد" : "—")}
                        </TableCell>
                        <TableCell align="right">
                          {record?.lateReason
                            ? lateReasonStatusLabel(record?.lateReasonStatus)
                            : "—"}
                        </TableCell>
                      </>
                    )}

                    <TableCell align="right">
                      {isTeacher ? (
                        hasMeasuredValue(record?.earlyLeaveMinutes) ? (
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                            sx={{ whiteSpace: "nowrap" }}
                          >
                            <span>{formatMinutes(record.earlyLeaveMinutes)}</span>
                            {Number(record.earlyLeaveMinutes) > 0 &&
                              record?.earlyLeaveApproved && (
                                <Chip
                                  label="معتمد"
                                  size="small"
                                  sx={{
                                    height: 22,
                                    color: "#237449",
                                    backgroundColor: "#E7F6ED",
                                    fontWeight: 800,
                                  }}
                                />
                              )}
                          </Stack>
                        ) : (
                          "—"
                        )
                      ) : record?.earlyLeaveApproved ? (
                        "استئذان معتمد"
                      ) : hasMeasuredValue(record?.earlyLeaveMinutes) ? (
                        formatMinutes(record.earlyLeaveMinutes)
                      ) : (
                        "غير مقاس"
                      )}
                    </TableCell>

                    <TableCell align="right">
                      {hasMeasuredValue(record?.workMinutes)
                        ? formatMinutes(record.workMinutes, { duration: true })
                        : "—"}
                    </TableCell>

                    <TableCell align="right">
                      <Chip
                        label={method === "manual" ? "يدوي" : "ذاتي"}
                        size="small"
                        sx={{
                          color: method === "manual" ? "#9A6B12" : "#237449",
                          backgroundColor: method === "manual" ? "#FFF3D8" : "#E7F6ED",
                          fontWeight: 800,
                        }}
                      />
                    </TableCell>

                    <TableCell align="right">{verify.gps ? "✅" : "—"}</TableCell>
                    <TableCell align="right">{verify.network ? "✅" : "—"}</TableCell>

                    {!isTeacher && (
                      <TableCell align="right">
                        {record?.checkOutAt
                          ? verificationLabel(record?.checkOutVerification)
                          : "—"}
                      </TableCell>
                    )}

                    <TableCell align="right">
                      {record?.distanceMeters === undefined || record?.distanceMeters === null
                        ? "—"
                        : `${Math.round(Number(record.distanceMeters) || 0)} م`}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
