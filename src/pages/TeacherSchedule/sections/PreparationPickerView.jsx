import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  ArrowBackRounded,
  CheckCircleRounded,
  CloseRounded,
  CloudUploadRounded,
  MenuBookRounded,
  RefreshRounded,
  SaveRounded,
  SearchRounded,
} from "@mui/icons-material";

import {
  formatDayDate,
  getDateForDay,
  getLectureId,
  getPreparationId,
  getSlotLabel,
  isActivityLecture,
} from "../teacherSchedule.logic";

export default function PreparationPickerView({
  weekStart,
  loading,
  refreshing,
  error,
  onBackToDashboard,
  onRefresh,
  search,
  setSearch,
  subjectFilter,
  setSubjectFilter,
  classFilter,
  setClassFilter,
  subjectOptions,
  classOptions,
  clearFilters,
  filteredLectures,
  visibleCoverCount,
  displayedDays,
  lecturesByDay,
  onOpenPreparation,
  selectedLecture,
  uploadedFile,
  submittingPreparation,
  fileInputRef,
  onCloseDialog,
  onChooseFile,
  onSubmitPreparation,
}) {
  return (
    <Box
      dir="rtl"
      sx={{
        minHeight: "100dvh",
        bgcolor: "#f6f4ef",
        px: { xs: 1, md: 2 },
        py: { xs: 1, md: 1.5 },
      }}
    >
      <Box sx={{ maxWidth: 1180, mx: "auto" }}>
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            px: { xs: 1.5, md: 2 },
            py: { xs: 1.35, md: 1.6 },
            mb: 1.25,
            border: "1px solid rgba(200,144,39,.22)",
            background: "linear-gradient(135deg, #fffdf8 0%, #fff8e9 100%)",
            boxShadow: "0 10px 26px rgba(18,47,77,.05)",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            spacing={1.25}
          >
            <Stack direction="row" alignItems="center" spacing={1.1}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2.2,
                  bgcolor: "#fff0cf",
                  color: "#ad7415",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <MenuBookRounded />
              </Box>

              <Box>
                <Typography
                  sx={{
                    color: "#0b2c4d",
                    fontWeight: 900,
                    fontSize: { xs: 20, md: 24 },
                    lineHeight: 1.2,
                  }}
                >
                  اختر الحصة وابدأ التحضير
                </Typography>
                <Typography sx={{ color: "#7f8a98", fontSize: 12, mt: 0.25 }}>
                  اختر حصة من القائمة، ثم ارفع ملف PDF واحفظ التحضير
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.8}>
              <Button
                variant="outlined"
                startIcon={<ArrowBackRounded />}
                onClick={onBackToDashboard}
                sx={{
                  borderRadius: 2,
                  px: 1.5,
                  fontWeight: 900,
                  color: "#214f77",
                  borderColor: "#cbd7e1",
                }}
              >
                لوحة التحكم
              </Button>

              <IconButton
                onClick={onRefresh}
                disabled={refreshing}
                sx={{
                  border: "1px solid #d9e1e8",
                  borderRadius: 2,
                  color: "#214f77",
                }}
              >
                <RefreshRounded
                  sx={{
                    animation: refreshing ? "spin 1s linear infinite" : "none",
                    "@keyframes spin": {
                      from: { transform: "rotate(0deg)" },
                      to: { transform: "rotate(360deg)" },
                    },
                  }}
                />
              </IconButton>
            </Stack>
          </Stack>
        </Paper>

        {error ? (
          <Alert severity="error" sx={{ mb: 1.25, borderRadius: 2 }}>
            {error}
          </Alert>
        ) : null}

        <Paper
          elevation={0}
          sx={{
            borderRadius: 2.15,
            p: 1,
            mb: 1.25,
            border: "1px solid #e1e6eb",
            bgcolor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "minmax(280px, 1fr) 210px 210px",
              },
              gap: 0.8,
            }}
          >
            <TextField
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ابحث باسم المادة أو الفصل أو رقم الحصة"
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded sx={{ color: "#8a95a3" }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              select
              label="المادة"
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
              size="small"
            >
              <MenuItem value="">كل المواد</MenuItem>
              {subjectOptions.map((subject) => (
                <MenuItem
                  key={subject.id || subject.label}
                  value={subject.id || subject.label}
                >
                  {subject.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="الفصل"
              value={classFilter}
              onChange={(event) => setClassFilter(event.target.value)}
              size="small"
            >
              <MenuItem value="">كل الفصول</MenuItem>
              {classOptions.map((classItem) => (
                <MenuItem key={classItem.id} value={classItem.id}>
                  {classItem.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: "1px solid #e1e6eb",
            bgcolor: "#fff",
            overflow: "hidden",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
            spacing={0.8}
            sx={{ px: 1.5, py: 1.2, borderBottom: "1px solid #edf0f3" }}
          >
            <Box>
              <Typography sx={{ color: "#0b2c4d", fontWeight: 900, fontSize: 17 }}>
                اختر الحصة التي تريد تحضيرها
              </Typography>
              <Typography sx={{ color: "#98a2af", fontSize: 11.5 }}>
                {filteredLectures.length} حصة في جدولك • المحضّر منها يمكن فتحه للمراجعة
              </Typography>
            </Box>

            {(search || subjectFilter || classFilter) && (
              <Button size="small" onClick={clearFilters} sx={{ fontWeight: 800 }}>
                مسح الفلاتر
              </Button>
            )}
          </Stack>

          {loading ? (
            <Box sx={{ minHeight: 260, display: "grid", placeItems: "center" }}>
              <CircularProgress size={32} />
            </Box>
          ) : filteredLectures.length === 0 && visibleCoverCount === 0 ? (
            <Box
              sx={{
                minHeight: 260,
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                px: 2,
              }}
            >
              <Stack alignItems="center" spacing={1}>
                <CheckCircleRounded sx={{ fontSize: 44, color: "#26956d" }} />
                <Typography sx={{ color: "#0b2c4d", fontWeight: 900 }}>
                  لا توجد حصص مطابقة
                </Typography>
                <Typography sx={{ color: "#98a2af", fontSize: 12 }}>
                  غيّر الفلاتر أو راجع الجدول الدراسي.
                </Typography>
              </Stack>
            </Box>
          ) : (
            <Stack divider={<Divider flexItem />} sx={{ px: 1.1, py: 0.4 }}>
              {displayedDays.flatMap((day) => {
                const dayDate = getDateForDay(weekStart, day.jsDay);
                const dayLectures = lecturesByDay.get(day.key) || [];

                return dayLectures.map((lecture, index) => {
                  const hasPrep = Boolean(getPreparationId(lecture.schedulePreparation));
                  return (
                    <Box
                      key={getLectureId(lecture)}
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          md: "120px minmax(0, 1fr) 220px",
                        },
                        alignItems: "center",
                        gap: 1,
                        py: 1.1,
                        px: 0.6,
                      }}
                    >
                      <Stack spacing={0.25}>
                        <Typography
                          sx={{ color: "#8a5c0d", fontWeight: 900, fontSize: 12.5 }}
                        >
                          {index === 0 ? day.label : ""}
                        </Typography>
                        <Typography sx={{ color: "#a0a9b5", fontSize: 10.5 }}>
                          {index === 0 ? formatDayDate(dayDate) : ""}
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                        sx={{ minWidth: 0 }}
                      >
                        <Chip
                          size="small"
                          label={getSlotLabel(lecture)}
                          sx={{
                            bgcolor: "#eef3f7",
                            color: "#284f6d",
                            fontWeight: 900,
                            flexShrink: 0,
                          }}
                        />

                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            noWrap
                            sx={{ color: "#0b2c4d", fontWeight: 900, fontSize: 13.5 }}
                          >
                            {lecture.scheduleSubject.label}
                          </Typography>
                          <Typography noWrap sx={{ color: "#8d98a6", fontSize: 11 }}>
                            {lecture.scheduleClassLabel}
                          </Typography>
                        </Box>
                      </Stack>

                      <Button
                        fullWidth
                        variant={hasPrep ? "outlined" : "contained"}
                        startIcon={<MenuBookRounded />}
                        disabled={isActivityLecture(lecture)}
                        onClick={() => onOpenPreparation(lecture)}
                        sx={{
                          minHeight: 40,
                          borderRadius: 2,
                          fontWeight: 900,
                          color: hasPrep ? "#1b7f60" : "#fff",
                          borderColor: hasPrep ? "#7bc8af" : undefined,
                          bgcolor: hasPrep ? "#f4fbf8" : "#c89027",
                          boxShadow: "none",
                          "&:hover": {
                            borderColor: hasPrep ? "#42a987" : undefined,
                            bgcolor: hasPrep ? "#eaf8f2" : "#ad7718",
                            boxShadow: "none",
                          },
                        }}
                      >
                        {hasPrep ? "فتح التحضير الموجود" : "إضافة تحضير"}
                      </Button>
                    </Box>
                  );
                });
              })}
            </Stack>
          )}
        </Paper>
      </Box>

      <Dialog
        open={Boolean(selectedLecture)}
        onClose={onCloseDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
      >
        <DialogTitle sx={{ p: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 1.6, py: 1.25, bgcolor: "#173f64", color: "#fff" }}
          >
            <Box>
              <Typography sx={{ fontWeight: 900, fontSize: 17 }}>
                رفع ملف التحضير
              </Typography>
              <Typography sx={{ color: "rgba(255,255,255,.72)", fontSize: 11 }}>
                {selectedLecture?.scheduleSubject?.label || "الحصة المختارة"}
              </Typography>
            </Box>

            <IconButton
              onClick={onCloseDialog}
              disabled={submittingPreparation}
              sx={{ color: "#fff" }}
            >
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ p: 1.6 }}>
          <Stack spacing={1.25}>
            <Paper variant="outlined" sx={{ p: 1.2, borderRadius: 2, bgcolor: "#fbfcfd" }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  label={selectedLecture ? getSlotLabel(selectedLecture) : ""}
                  sx={{ fontWeight: 900 }}
                />
                <Box>
                  <Typography sx={{ color: "#0b2c4d", fontWeight: 900 }}>
                    {selectedLecture?.scheduleSubject?.label || ""}
                  </Typography>
                  <Typography sx={{ color: "#8f99a7", fontSize: 11 }}>
                    {selectedLecture?.scheduleClassLabel || ""}
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            <Box
              component="label"
              sx={{
                minHeight: 180,
                border: "2px dashed #d7c28e",
                borderRadius: 2.5,
                bgcolor: uploadedFile ? "#fffaf0" : "#fffdf9",
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                px: 2,
                cursor: "pointer",
                transition: "all .2s ease",
                "&:hover": { bgcolor: "#fff8e9", borderColor: "#c89027" },
              }}
            >
              <input
                ref={fileInputRef}
                hidden
                type="file"
                accept="application/pdf,.pdf"
                onChange={onChooseFile}
              />

              <Stack alignItems="center" spacing={0.8}>
                <Box
                  sx={{
                    width: 50,
                    height: 50,
                    borderRadius: 2,
                    bgcolor: "#fff0cf",
                    color: "#ad7415",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <CloudUploadRounded />
                </Box>
                <Typography sx={{ color: "#0b2c4d", fontWeight: 900 }}>
                  {uploadedFile ? uploadedFile.name : "اضغط لاختيار ملف PDF"}
                </Typography>
                <Typography sx={{ color: "#9aa4b1", fontSize: 11 }}>
                  PDF فقط — الحد الأقصى 20 ميجابايت
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 1.6, pb: 1.5, gap: 0.8 }}>
          <Button
            variant="outlined"
            onClick={onCloseDialog}
            disabled={submittingPreparation}
            sx={{ borderRadius: 2, fontWeight: 900 }}
          >
            إلغاء
          </Button>
          <Button
            variant="contained"
            startIcon={
              submittingPreparation ? (
                <CircularProgress size={17} color="inherit" />
              ) : (
                <SaveRounded />
              )
            }
            onClick={onSubmitPreparation}
            disabled={!uploadedFile || submittingPreparation}
            sx={{
              borderRadius: 2,
              fontWeight: 900,
              bgcolor: "#173f64",
              "&:hover": { bgcolor: "#0e3151" },
            }}
          >
            حفظ التحضير
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
