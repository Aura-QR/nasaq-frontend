import {
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Pagination,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { DeleteOutlineRounded, EditRounded } from "@mui/icons-material";
import {
  METHOD_LABELS,
  formatMinutes,
  formatTime,
  getRecordId,
  getRecordedByName,
  getStaffEntity,
  getStaffId,
  getStaffName,
  getTeacherEntity,
  getTeacherName,
  getVerification,
  normalizeRecordDate,
  pageCardSx,
  roleLabel,
  verificationLabel,
} from "../attendanceAdmin.logic";

export default function DailyLogTable({
  mode,
  loading,
  records,
  timezone,
  totalPages,
  page,
  onPageChange,
  showPagination,
  canEditRecords,
  canDeleteRecords,
  currentUserId,
  onEdit,
  onDelete,
}) {
  const isTeacher = mode === "teacher";
  const colSpan = isTeacher ? 14 : 13;

  return (
    <Paper elevation={0} sx={{ ...pageCardSx, overflow: "hidden" }}>
      {loading ? (
        <Box sx={{ minHeight: 300, display: "grid", placeItems: "center" }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ backgroundColor: "rgba(36,74,112,.035)" }}>
                <TableCell align="right">{isTeacher ? "المعلم" : "الموظف"}</TableCell>
                <TableCell align="right">التاريخ</TableCell>
                <TableCell align="right">الحضور</TableCell>
                <TableCell align="right">الانصراف</TableCell>
                <TableCell align="right">التأخير</TableCell>
                {isTeacher && <TableCell align="right">سبب التأخير</TableCell>}
                <TableCell align="right">مدة العمل</TableCell>
                <TableCell align="right">طريقة الانصراف</TableCell>
                <TableCell align="right">طريقة الحضور</TableCell>
                {isTeacher ? (
                  <>
                    <TableCell align="right">GPS</TableCell>
                    <TableCell align="right">الشبكة</TableCell>
                    <TableCell align="right">المسافة</TableCell>
                  </>
                ) : (
                  <>
                    <TableCell align="right">تحقق الحضور</TableCell>
                    <TableCell align="right">تحقق الانصراف</TableCell>
                    <TableCell align="right">المسافة ح/ص</TableCell>
                  </>
                )}
                <TableCell align="right">سجّله</TableCell>
                <TableCell align="center">إجراءات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!records.length ? (
                <TableRow>
                  <TableCell colSpan={colSpan} align="center" sx={{ py: 6, color: "#708198" }}>
                    لا توجد سجلات مطابقة للفلتر الحالي.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((record, index) => {
                  const person = isTeacher ? getTeacherEntity(record) : getStaffEntity(record);
                  const verification = getVerification(record);
                  const manual = record?.method === "manual";
                  const weak = !manual && verification.gps !== verification.network;
                  const id = getRecordId(record) || index;
                  const isSelfStaffRecord =
                    !isTeacher && Boolean(currentUserId && getStaffId(record) === currentUserId);

                  return (
                    <TableRow
                      key={id}
                      hover
                      sx={{
                        backgroundColor: manual
                          ? "rgba(255,243,216,.28)"
                          : weak
                            ? "rgba(251,240,216,.18)"
                            : "transparent",
                      }}
                    >
                      <TableCell align="right">
                        <Box>
                          <Typography sx={{ fontSize: 11, fontWeight: 900 }}>
                            {isTeacher ? getTeacherName(person) : getStaffName(person)}
                          </Typography>
                          <Typography sx={{ color: "#708198", fontSize: 8.5 }}>
                            {isTeacher
                              ? person?.email || person?.phoneNumber || ""
                              : roleLabel(record?.role, record?.jobLabel)}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right">{normalizeRecordDate(record) || "—"}</TableCell>
                      <TableCell align="right">{formatTime(record?.checkInAt, timezone)}</TableCell>
                      <TableCell align="right">{formatTime(record?.checkOutAt, timezone)}</TableCell>
                      <TableCell align="right">
                        {record?.lateMinutes === null || record?.lateMinutes === undefined
                          ? "غير مقاس"
                          : formatMinutes(record.lateMinutes)}
                      </TableCell>

                      {isTeacher && (
                        /*
                          The teacher's own account of the lateness. It was
                          being stored and shown nowhere: a director saw "20
                          minutes" and an explanation existed one table away
                          that nothing displayed.
                        */
                        <TableCell align="right" sx={{ maxWidth: 220 }}>
                          {record?.lateReason ? (
                            <Tooltip title={record.lateReason} arrow>
                              <Typography
                                sx={{
                                  fontSize: 10,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {record.lateReason}
                              </Typography>
                            </Tooltip>
                          ) : (record?.lateMinutes ?? 0) > 0 ? (
                            <Chip
                              size="small"
                              label="لم يُذكر بعد"
                              sx={{
                                fontSize: 8.5,
                                height: 18,
                                color: "#9A6B12",
                                backgroundColor: "#FFF3D8",
                                fontWeight: 800,
                              }}
                            />
                          ) : (
                            <Typography sx={{ color: "#B6C0CC", fontSize: 10 }}>—</Typography>
                          )}
                        </TableCell>
                      )}

                      <TableCell align="right">
                        {formatMinutes(record?.workMinutes, { duration: true })}
                      </TableCell>
                      <TableCell align="right">
                        {METHOD_LABELS[record?.checkOutMethod] || record?.checkOutMethod || "—"}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          size="small"
                          label={manual ? "يدوي" : weak ? "ذاتي — جزئي" : "ذاتي"}
                          sx={{
                            color: manual || weak ? "#9A6B12" : "#237449",
                            backgroundColor: manual || weak ? "#FFF3D8" : "#E7F6ED",
                            fontWeight: 800,
                          }}
                        />
                      </TableCell>

                      {isTeacher ? (
                        <>
                          <TableCell align="right">{verification.gps ? "✅" : "—"}</TableCell>
                          <TableCell align="right">{verification.network ? "✅" : "—"}</TableCell>
                          <TableCell align="right">
                            {record?.distanceMeters === undefined || record?.distanceMeters === null
                              ? "—"
                              : `${Math.round(Number(record.distanceMeters) || 0)} م`}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell align="right">
                            {verificationLabel(record?.verification)}
                          </TableCell>
                          <TableCell align="right">
                            {record?.checkOutAt
                              ? verificationLabel(record?.checkOutVerification)
                              : "—"}
                          </TableCell>
                          <TableCell align="right">
                            {`${record?.distanceMeters == null ? "—" : `${Math.round(Number(record.distanceMeters) || 0)}م`} / ${record?.checkOutDistanceMeters == null ? "—" : `${Math.round(Number(record.checkOutDistanceMeters) || 0)}م`}`}
                          </TableCell>
                        </>
                      )}

                      <TableCell align="right">
                        {manual ? getRecordedByName(record) : "—"}
                      </TableCell>

                      <TableCell align="center">
                        {isSelfStaffRecord ? (
                          <Typography sx={{ color: "#98A2B3", fontSize: 11 }}>—</Typography>
                        ) : !isTeacher && !canEditRecords && !canDeleteRecords ? (
                          <Typography sx={{ color: "#98A2B3", fontSize: 11 }}>—</Typography>
                        ) : (
                          <Stack direction="row" justifyContent="center" spacing={0.2}>
                            {canEditRecords && (
                              <Tooltip title="تعديل">
                                <IconButton size="small" onClick={() => onEdit(record)}>
                                  <EditRounded fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            {canDeleteRecords && (
                              <Tooltip title="حذف">
                                <IconButton
                                  size="small"
                                  onClick={() => onDelete(record)}
                                  sx={{ color: "#C94848" }}
                                >
                                  <DeleteOutlineRounded fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {showPagination && totalPages > 1 && (
        <Stack alignItems="center" sx={{ py: 1.5 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, value) => onPageChange(value)}
            color="primary"
          />
        </Stack>
      )}
    </Paper>
  );
}
