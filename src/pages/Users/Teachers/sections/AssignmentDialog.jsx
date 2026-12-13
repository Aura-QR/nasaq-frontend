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
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";

import { fetchLectureFeasibility } from "@/APIs/school/lectures";
import {
  COLORS,
  computeProjectedTeacherCapacity,
  findDuplicateAssignment,
  pickSelectedTermId,
  unwrap,
} from "../assignments.logic";

const EMPTY_CAPACITY = {
  loading: false,
  currentLoad: 0,
  projectedLoad: 0,
  capacity: 0,
  addedLoad: 0,
  error: "",
};

const AssignmentDialog = ({
  open,
  loading,
  teachers,
  offerings,
  classes,
  terms,
  assignments,
  selectedTermId,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState({
    termId: "",
    teacherId: "",
    subjectOfferingId: "",
    classId: "",
  });

  const [liveCapacity, setLiveCapacity] = useState(EMPTY_CAPACITY);

  const defaultTermId = useMemo(
    () => pickSelectedTermId(terms, selectedTermId),
    [terms, selectedTermId]
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm({
      termId: defaultTermId,
      teacherId: "",
      subjectOfferingId: "",
      classId: "",
    });
    setLiveCapacity(EMPTY_CAPACITY);
  }, [open, defaultTermId]);

  useEffect(() => {
    if (open && !form.termId && defaultTermId) {
      setForm((current) => ({
        ...current,
        termId: defaultTermId,
        subjectOfferingId: "",
        classId: "",
      }));
    }
  }, [open, form.termId, defaultTermId]);

  const filteredOfferings = useMemo(
    () =>
      offerings.filter((item) => !form.termId || item.termId === form.termId),
    [offerings, form.termId]
  );

  const selectedOffering = useMemo(
    () => offerings.find((item) => item.id === form.subjectOfferingId) || null,
    [form.subjectOfferingId, offerings]
  );

  const selectedGradeId = selectedOffering?.gradeLevelId || "";

  const availableClasses = useMemo(
    () =>
      classes.filter(
        (item) => !selectedGradeId || item.gradeLevelId === selectedGradeId
      ),
    [classes, selectedGradeId]
  );

  const selectedTerm = useMemo(
    () => terms.find((item) => item.id === form.termId) || null,
    [terms, form.termId]
  );

  const duplicateAssignment = useMemo(
    () => findDuplicateAssignment(assignments, form),
    [assignments, form]
  );

  useEffect(() => {
    if (
      !open ||
      !form.teacherId ||
      !selectedOffering?.termId ||
      duplicateAssignment
    ) {
      setLiveCapacity(EMPTY_CAPACITY);
      return undefined;
    }

    let active = true;

    setLiveCapacity((current) => ({
      ...current,
      loading: true,
      error: "",
    }));

    const timer = window.setTimeout(async () => {
      const result = await fetchLectureFeasibility(
        { termId: selectedOffering.termId },
        { force: true }
      );

      if (!active) return;

      if (result?.status === false) {
        setLiveCapacity({
          ...EMPTY_CAPACITY,
          error: result?.message || "تعذر حساب حمل المعلم",
        });
        return;
      }

      const payload = unwrap(result?.data);
      const computed = computeProjectedTeacherCapacity(payload, {
        teacherId: form.teacherId,
        selectedOffering,
        classId: form.classId,
        availableClassCount: availableClasses.length,
      });

      setLiveCapacity({
        loading: false,
        ...computed,
        error: "",
      });
    }, 500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    open,
    form.teacherId,
    form.classId,
    selectedOffering,
    availableClasses.length,
    duplicateAssignment,
  ]);

  const projectedOverCapacity =
    liveCapacity.capacity > 0 &&
    liveCapacity.projectedLoad > liveCapacity.capacity;

  const valid =
    Boolean(form.termId) &&
    Boolean(form.teacherId) &&
    Boolean(form.subjectOfferingId) &&
    !duplicateAssignment &&
    !projectedOverCapacity;

  const handleTermChange = (value) => {
    setForm((current) => ({
      ...current,
      termId: value,
      subjectOfferingId: "",
      classId: "",
    }));
  };

  const handleOfferingChange = (value) => {
    setForm((current) => ({
      ...current,
      subjectOfferingId: value,
      classId: "",
    }));
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: "18px",
          direction: "rtl",
          overflow: "hidden",
        },
      }}
    >
      <DialogTitle sx={{ px: 3, pt: 2.6, pb: 0.7 }}>
        <Typography
          component="div"
          sx={{ color: COLORS.navy, fontSize: 21, fontWeight: 900 }}
        >
          إسناد مادة إلى معلم
        </Typography>

        <Typography
          component="div"
          sx={{
            mt: 0.45,
            color: COLORS.muted,
            fontSize: 11,
            lineHeight: 1.7,
          }}
        >
          اترك الفصل على «كل فصول الصف» للإسناد العام، أو اختر فصلًا محددًا عند
          تقسيم الصف بين أكثر من معلم.
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ px: 3, pt: "18px !important", pb: 1 }}>
        <Stack spacing={2}>
          <TextField
            select
            fullWidth
            label="الترم"
            value={form.termId}
            onChange={(event) => handleTermChange(event.target.value)}
            disabled={loading}
            helperText="اختر الترم أولًا حتى تظهر عروض المواد الصحيحة وخطة الحصص الخاصة به."
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
          >
            {terms.map((term) => (
              <MenuItem key={term.id} value={term.id}>
                {term.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="المعلم"
            value={form.teacherId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                teacherId: event.target.value,
              }))
            }
            disabled={loading}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
          >
            {teachers.map((teacher) => (
              <MenuItem key={teacher.id} value={teacher.id}>
                {teacher.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="المادة"
            value={form.subjectOfferingId}
            onChange={(event) => handleOfferingChange(event.target.value)}
            disabled={loading || !form.termId}
            helperText={
              form.termId
                ? `${filteredOfferings.length} عرض مادة في ${
                    selectedTerm?.label || "الترم المختار"
                  }`
                : "اختر الترم أولًا"
            }
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
          >
            {filteredOfferings.map((offering) => (
              <MenuItem key={offering.id} value={offering.id}>
                {offering.label}
                {offering.termLabel ? ` — ${offering.termLabel}` : ""}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="الفصل"
            value={form.classId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                classId: event.target.value,
              }))
            }
            disabled={loading || !form.subjectOfferingId}
            helperText={
              form.subjectOfferingId
                ? "اختياري — عدم اختيار فصل يعني كل فصول الصف."
                : "اختر المادة أولًا لعرض فصول الصف."
            }
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
          >
            <MenuItem value="">كل فصول الصف</MenuItem>

            {availableClasses.map((classItem) => (
              <MenuItem key={classItem.id} value={classItem.id}>
                {classItem.name}
              </MenuItem>
            ))}
          </TextField>

          {duplicateAssignment ? (
            <Alert
              severity="error"
              sx={{ borderRadius: "12px", fontSize: 9.5, fontWeight: 700 }}
            >
              {duplicateAssignment.classId
                ? "هذا المعلم لديه إسناد لهذه المادة على هذا الفصل بالفعل."
                : "هذا المعلم لديه إسناد عام لهذه المادة بالفعل ويغطي كل فصول الصف."}
            </Alert>
          ) : null}

          {form.teacherId && form.subjectOfferingId ? (
            <Paper
              elevation={0}
              sx={{
                p: 1.2,
                border: `1px solid ${
                  projectedOverCapacity
                    ? "rgba(209,67,67,0.24)"
                    : "rgba(36,74,112,0.09)"
                }`,
                borderRadius: "12px",
                backgroundColor: projectedOverCapacity ? "#fff3f3" : "#f8fafc",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
                flexWrap="wrap"
              >
                <Box>
                  <Typography
                    sx={{ color: COLORS.muted, fontSize: 9, fontWeight: 800 }}
                  >
                    حمل المعلم المتوقع بعد الإسناد
                  </Typography>

                  {liveCapacity.loading ? (
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.6}
                      sx={{ mt: 0.5 }}
                    >
                      <CircularProgress
                        size={14}
                        sx={{ color: COLORS.navy }}
                      />
                      <Typography sx={{ color: COLORS.muted, fontSize: 9.5 }}>
                        جاري حساب السعة...
                      </Typography>
                    </Stack>
                  ) : liveCapacity.error ? (
                    <Typography
                      sx={{
                        mt: 0.45,
                        color: COLORS.red,
                        fontSize: 9.5,
                        fontWeight: 700,
                      }}
                    >
                      {liveCapacity.error}
                    </Typography>
                  ) : (
                    <Stack
                      direction="row"
                      alignItems="baseline"
                      spacing={0.5}
                      sx={{ mt: 0.35 }}
                    >
                      <Typography
                        sx={{
                          color: projectedOverCapacity
                            ? COLORS.red
                            : COLORS.navy,
                          fontSize: 22,
                          fontWeight: 950,
                          direction: "ltr",
                        }}
                      >
                        {liveCapacity.projectedLoad}/{liveCapacity.capacity}
                      </Typography>

                      <Typography sx={{ color: COLORS.muted, fontSize: 8.5 }}>
                        حصة أسبوعيًا
                      </Typography>
                    </Stack>
                  )}
                </Box>

                {!liveCapacity.loading && !liveCapacity.error ? (
                  <Chip
                    size="small"
                    label={
                      projectedOverCapacity
                        ? `زيادة ${
                            liveCapacity.projectedLoad - liveCapacity.capacity
                          }`
                        : `+${liveCapacity.addedLoad} من هذا الإسناد`
                    }
                    sx={{
                      height: 26,
                      color: projectedOverCapacity ? COLORS.red : COLORS.green,
                      bgcolor: projectedOverCapacity ? "#ffe8e8" : "#eaf7f1",
                      fontSize: 9,
                      fontWeight: 850,
                    }}
                  />
                ) : null}
              </Stack>

              {!form.classId && availableClasses.length > 1 ? (
                <Typography
                  sx={{
                    mt: 0.55,
                    color: COLORS.muted,
                    fontSize: 8.5,
                    lineHeight: 1.55,
                  }}
                >
                  لأن الإسناد على «كل فصول الصف»، تم حساب حصص المادة على{" "}
                  {availableClasses.length} فصول.
                </Typography>
              ) : null}
            </Paper>
          ) : null}

          {projectedOverCapacity ? (
            <Alert
              severity="error"
              sx={{ borderRadius: "12px", fontSize: 9.5, fontWeight: 700 }}
            >
              لا يمكن حفظ هذا الإسناد لأنه سيرفع حمل المعلم فوق السعة الأسبوعية.
            </Alert>
          ) : null}

          {form.subjectOfferingId && availableClasses.length === 0 ? (
            <Alert severity="info" sx={{ borderRadius: "12px", fontSize: 11 }}>
              لا توجد فصول ظاهرة لهذا الصف حاليًا. يمكنك حفظ الإسناد على «كل فصول
              الصف».
            </Alert>
          ) : null}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{ px: 3, pt: 1.5, pb: 2.5, gap: 1, justifyContent: "flex-start" }}
      >
        <Button
          variant="contained"
          onClick={() => onSubmit(form)}
          disabled={loading || !valid}
          sx={{
            minWidth: 145,
            minHeight: 44,
            borderRadius: "11px",
            bgcolor: COLORS.navy,
            fontWeight: 800,
            boxShadow: "none",
            "&:hover": { bgcolor: COLORS.navy2, boxShadow: "none" },
          }}
        >
          {loading ? (
            <CircularProgress size={20} color="inherit" />
          ) : (
            "حفظ الإسناد"
          )}
        </Button>

        <Button
          variant="outlined"
          onClick={onClose}
          disabled={loading}
          sx={{
            minHeight: 44,
            borderRadius: "11px",
            color: COLORS.navy,
            borderColor: COLORS.border,
            fontWeight: 700,
          }}
        >
          إلغاء
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AssignmentDialog;
