import {
  AddRounded,
  AssignmentIndRounded,
  DeleteOutlineRounded,
  MenuBookRounded,
  PersonRounded,
  SearchRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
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
  Tooltip,
  Typography,
} from "@mui/material";

import { COLORS } from "../assignments.logic";

const AssignmentsTable = ({
  statistics,
  terms,
  selectedTermId,
  loading,
  search,
  visibleAssignments,
  teachersCount,
  offeringsCount,
  deletingId,
  onTermChange,
  onSearchChange,
  onOpenCreate,
  onRemove,
}) => (
  <>
    <Stack direction={{ xs: "column", md: "row" }} gap={1} sx={{ mb: 1.5 }}>
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          p: 1.25,
          border: `1px solid ${COLORS.border}`,
          borderRadius: "14px",
        }}
      >
        <Stack direction="row" alignItems="center" gap={1}>
          <AssignmentIndRounded sx={{ color: COLORS.navy2 }} />
          <Box>
            <Typography
              sx={{ color: COLORS.muted, fontSize: 9.5, fontWeight: 700 }}
            >
              إجمالي الإسنادات
            </Typography>
            <Typography
              sx={{ color: COLORS.navy, fontSize: 20, fontWeight: 900 }}
            >
              {statistics.assignments}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          flex: 1,
          p: 1.25,
          border: `1px solid ${COLORS.border}`,
          borderRadius: "14px",
        }}
      >
        <Stack direction="row" alignItems="center" gap={1}>
          <PersonRounded sx={{ color: COLORS.green }} />
          <Box>
            <Typography
              sx={{ color: COLORS.muted, fontSize: 9.5, fontWeight: 700 }}
            >
              معلمون لديهم إسناد
            </Typography>
            <Typography
              sx={{ color: COLORS.navy, fontSize: 20, fontWeight: 900 }}
            >
              {statistics.teachers}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          flex: 1,
          p: 1.25,
          border: `1px solid ${COLORS.border}`,
          borderRadius: "14px",
        }}
      >
        <Stack direction="row" alignItems="center" gap={1}>
          <MenuBookRounded sx={{ color: COLORS.gold }} />
          <Box>
            <Typography
              sx={{ color: COLORS.muted, fontSize: 9.5, fontWeight: 700 }}
            >
              إسنادات لفصل محدد
            </Typography>
            <Typography
              sx={{ color: COLORS.navy, fontSize: 20, fontWeight: 900 }}
            >
              {statistics.classSpecific}
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Stack>

    <Paper
      elevation={0}
      sx={{
        mb: 1.5,
        p: 1.2,
        border: `1px solid ${COLORS.border}`,
        borderRadius: "15px",
      }}
    >
      <Stack direction={{ xs: "column", md: "row" }} gap={1}>
        <TextField
          select
          size="small"
          label="الترم"
          value={selectedTermId}
          disabled={loading || !terms.length}
          onChange={(event) => onTermChange(event.target.value || "")}
          sx={{
            minWidth: { xs: "100%", md: 240 },
            "& .MuiOutlinedInput-root": { borderRadius: "11px" },
          }}
        >
          {terms.map((term) => (
            <MenuItem key={term.id} value={term.id}>
              {term.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          fullWidth
          size="small"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="ابحث بالمعلم أو المادة أو الصف أو الفصل"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded sx={{ color: "#8b98a4" }} />
              </InputAdornment>
            ),
          }}
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "11px" } }}
        />
      </Stack>
    </Paper>

    <Paper
      elevation={0}
      sx={{
        border: `1px solid ${COLORS.border}`,
        borderRadius: "18px",
        overflow: "hidden",
        bgcolor: "#fff",
      }}
    >
      <Box sx={{ px: 2, py: 1.4 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box>
            <Typography
              sx={{ color: COLORS.navy, fontSize: 16, fontWeight: 900 }}
            >
              الإسنادات المسجلة
            </Typography>

            <Typography sx={{ mt: 0.1, color: COLORS.muted, fontSize: 9.5 }}>
              الإسنادات المعروضة تخص الترم المختار فقط. «كل الفصول» يعني أن
              الإسناد يشمل جميع فصول الصف.
            </Typography>
          </Box>

          <Chip
            size="small"
            label={`${visibleAssignments.length} إسناد`}
            sx={{ bgcolor: "#eef3f7", color: COLORS.navy, fontWeight: 800 }}
          />
        </Stack>
      </Box>

      <Divider />

      {loading ? (
        <Box sx={{ py: 8, display: "grid", placeItems: "center" }}>
          <CircularProgress size={30} sx={{ color: COLORS.navy }} />
        </Box>
      ) : visibleAssignments.length === 0 ? (
        <Box sx={{ py: 8, px: 2, textAlign: "center" }}>
          <AssignmentIndRounded sx={{ fontSize: 46, color: "#c3cbd3" }} />

          <Typography
            sx={{ mt: 1, color: COLORS.navy, fontSize: 15, fontWeight: 900 }}
          >
            {search
              ? "لا توجد إسنادات مطابقة"
              : "لا توجد إسنادات معلمين في هذا الترم"}
          </Typography>

          {!search ? (
            <Button
              variant="contained"
              startIcon={<AddRounded />}
              onClick={onOpenCreate}
              disabled={!teachersCount || !offeringsCount}
              sx={{
                mt: 1.5,
                borderRadius: "11px",
                bgcolor: COLORS.navy,
                fontWeight: 800,
                boxShadow: "none",
              }}
            >
              إضافة أول إسناد
            </Button>
          ) : null}
        </Box>
      ) : (
        <TableContainer>
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#fafbfd" }}>
                {["المعلم", "المادة", "الصف", "الفصل", ""].map(
                  (header, index) => (
                    <TableCell
                      key={`${header}-${index}`}
                      align="right"
                      sx={{
                        py: 1.2,
                        color: COLORS.muted,
                        fontSize: 10,
                        fontWeight: 800,
                        borderBottom: `1px solid ${COLORS.border}`,
                      }}
                    >
                      {header}
                    </TableCell>
                  )
                )}
              </TableRow>
            </TableHead>

            <TableBody>
              {visibleAssignments.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell
                    align="right"
                    sx={{ color: COLORS.navy, fontSize: 11, fontWeight: 800 }}
                  >
                    {item.teacherName}
                  </TableCell>

                  <TableCell
                    align="right"
                    sx={{ color: COLORS.navy, fontSize: 11, fontWeight: 700 }}
                  >
                    {item.subjectName}
                  </TableCell>

                  <TableCell
                    align="right"
                    sx={{ color: COLORS.muted, fontSize: 10.5 }}
                  >
                    {item.gradeName}
                  </TableCell>

                  <TableCell align="right">
                    <Chip
                      size="small"
                      label={item.className}
                      sx={{
                        height: 24,
                        bgcolor: item.classId ? COLORS.goldSoft : "#edf6f2",
                        color: item.classId ? COLORS.gold : COLORS.green,
                        fontSize: 9,
                        fontWeight: 800,
                      }}
                    />
                  </TableCell>

                  <TableCell align="left" sx={{ width: 60 }}>
                    <Tooltip title="حذف الإسناد">
                      <span>
                        <IconButton
                          onClick={() => onRemove(item)}
                          disabled={deletingId === item.id}
                          sx={{
                            color: COLORS.red,
                            bgcolor: "#fff2f2",
                            borderRadius: "9px",
                            "&:hover": { bgcolor: "#ffe7e7" },
                          }}
                        >
                          {deletingId === item.id ? (
                            <CircularProgress size={18} color="inherit" />
                          ) : (
                            <DeleteOutlineRounded fontSize="small" />
                          )}
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  </>
);

export default AssignmentsTable;
