import { RefreshRounded } from "@mui/icons-material";
import {
  Autocomplete,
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

import { addDays } from "@/APIs/school/duty";
import { toArabicDigits } from "@/utils/arabicDigits";
import {
  adminRoleLabel,
  formatLoadSummary,
  getHistoryTeacherNames,
  isValidPlannedAbsence,
  splitSuggestions,
} from "../coverageBoard.logic";

export const PlannedAbsenceDialog = ({
  planned,
  busy,
  teachers,
  onChange,
  onClose,
  onSave,
}) => {
  const maxDateTo = planned?.date ? addDays(planned.date, 30) : undefined;
  const canSave = !busy && isValidPlannedAbsence(planned, maxDateTo);

  return (
    <Dialog
      open={Boolean(planned)}
      onClose={() => !busy && onClose()}
      fullWidth
      maxWidth="sm"
      dir="rtl"
    >
      <DialogTitle>تسجيل غياب مسبق</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Autocomplete
            options={teachers}
            getOptionLabel={(t) => t.name}
            value={teachers.find((t) => t.id === planned?.teacherId) || null}
            onChange={(_, t) =>
              onChange((p) => ({ ...p, teacherId: t?.id || "" }))
            }
            renderInput={(params) => (
              <TextField {...params} label="المعلم" required />
            )}
          />
          <TextField
            type="date"
            label="من تاريخ"
            InputLabelProps={{ shrink: true }}
            value={planned?.date || ""}
            onChange={(e) =>
              onChange((p) => ({
                ...p,
                date: e.target.value,
                dateTo: e.target.value,
              }))
            }
          />
          <TextField
            type="date"
            label="إلى تاريخ"
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: planned?.date, max: maxDateTo }}
            value={planned?.dateTo || ""}
            onChange={(e) => onChange((p) => ({ ...p, dateTo: e.target.value }))}
          />
          <TextField
            label="السبب"
            required
            multiline
            minRows={3}
            inputProps={{ maxLength: 500 }}
            value={planned?.reason || ""}
            onChange={(e) => onChange((p) => ({ ...p, reason: e.target.value }))}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={onClose}>
          إغلاق
        </Button>
        <Button variant="contained" disabled={!canSave} onClick={onSave}>
          حفظ
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const CancelPlannedDialog = ({
  cancelPlanned,
  busy,
  onClose,
  onRemove,
}) => (
  <Dialog
    open={Boolean(cancelPlanned)}
    onClose={() => !busy && onClose()}
    dir="rtl"
  >
    <DialogTitle>إلغاء الغياب المسبق</DialogTitle>
    <DialogContent>اختر الأيام التي تريد إلغاء الغياب فيها.</DialogContent>
    <DialogActions>
      <Button disabled={busy} onClick={onClose}>
        رجوع
      </Button>
      <Button disabled={busy} onClick={() => onRemove("day")}>
        هذا اليوم فقط
      </Button>
      {cancelPlanned?.groupId && (
        <Button disabled={busy} color="error" onClick={() => onRemove("group")}>
          كل الأيام
        </Button>
      )}
    </DialogActions>
  </Dialog>
);

export const PickSubstituteDialog = ({ target, busy, onClose, onPick }) => {
  const { teachers, admins } = splitSuggestions(target?.suggestions ?? []);

  const renderSuggestion = (suggestion) => {
    const { load } = suggestion;
    const loadSummary = formatLoadSummary(load, toArabicDigits);

    return (
      <Paper
        key={suggestion.teacherId}
        variant="outlined"
        sx={{
          p: 1.5,
          borderRadius: 2,
          display: "flex",
          flexDirection: load ? { xs: "column", sm: "row" } : "row",
          alignItems: load ? { xs: "stretch", sm: "center" } : "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: "12px",
              fontWeight: 800,
            }}
          >
            {suggestion.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {suggestion.type === "Admin"
              ? adminRoleLabel(suggestion.role)
              : suggestion.specialization || "بدون تخصص"}
          </Typography>
          {loadSummary && (
            <Typography variant="body2" color="text.secondary">
              {loadSummary}
            </Typography>
          )}
        </Box>
        <Stack
          direction="row"
          alignItems="center"
          spacing={load ? 0 : 1}
          gap={load ? 1 : undefined}
          flexWrap={load ? "wrap" : undefined}
        >
          {suggestion.sameSubject && (
            <Chip size="small" color="success" label="نفس التخصص" />
          )}
          {load?.busyBefore && load?.busyAfter && (
            <Chip size="small" color="warning" label="حصة قبلها وبعدها" />
          )}
          {load?.heavy && (
            <Chip
              size="small"
              color="error"
              variant="outlined"
              label="الأكثر تكليفًا"
            />
          )}
          {load?.coversToday > 0 && <Chip size="small" label="مكلّف اليوم" />}
          <Button
            size="small"
            variant="contained"
            disabled={busy}
            onClick={() => onPick(suggestion.teacherId)}
          >
            كلّفه
          </Button>
        </Stack>
      </Paper>
    );
  };

  return (
    <Dialog
      open={Boolean(target)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      dir="rtl"
      PaperProps={{ sx: { borderRadius: "18px" } }}
    >
      <DialogTitle>
        اختر بديل — الحصة {toArabicDigits(target?.slot)} · {target?.className}
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {target?.subjectName} · بدل {target?.absentTeacherName ?? "—"}
        </Typography>

        <Stack spacing={1}>
          {teachers.map(renderSuggestion)}
          {admins.length > 0 && (
            <>
              <Typography
                sx={{
                  pt: teachers.length ? 1 : 0,
                  fontSize: "12px",
                  fontWeight: 900,
                  color: "var(--color-navy-deep)",
                }}
              >
                المساعدون الإداريون
              </Typography>
              {admins.map(renderSuggestion)}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إغلاق</Button>
      </DialogActions>
    </Dialog>
  );
};

export const SupervisorsDialog = ({
  open,
  busy,
  teachers,
  value,
  onChange,
  notes,
  onNotesChange,
  onClose,
  onSave,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    fullWidth
    maxWidth="xs"
    dir="rtl"
    PaperProps={{ sx: { borderRadius: "18px" } }}
  >
    <DialogTitle>مناوبة اليوم</DialogTitle>
    <DialogContent dividers>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        اختار مناوب أو اتنين. الحفظ بيستبدل مناوبة اليوم كلها.
      </Typography>
      <Stack spacing={2}>
        <TextField
          select
          fullWidth
          size="small"
          label="المناوبون"
          SelectProps={{
            multiple: true,
            value,
            onChange: (event) => onChange(event.target.value),
            renderValue: (selected) =>
              selected
                .map((id) => teachers.find((t) => t.id === id)?.name ?? id)
                .join("، "),
          }}
        >
          {teachers.map((teacher) => (
            <MenuItem key={teacher.id} value={teacher.id}>
              {teacher.name}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          fullWidth
          size="small"
          label="ملاحظات المناوبة (اختياري)"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          multiline
          minRows={2}
        />
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>إلغاء</Button>
      <Button variant="contained" onClick={onSave} disabled={busy}>
        حفظ
      </Button>
    </DialogActions>
  </Dialog>
);

export const SupervisorHistoryDialog = ({
  open,
  loading,
  rows,
  from,
  to,
  onFromChange,
  onToChange,
  onRefresh,
  onClose,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    fullWidth
    maxWidth="sm"
    dir="rtl"
    PaperProps={{ sx: { borderRadius: "18px" } }}
  >
    <DialogTitle>سجل المناوبات</DialogTitle>
    <DialogContent dividers>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ mb: 2 }}
      >
        <TextField
          type="date"
          size="small"
          label="من"
          value={from}
          onChange={(event) => onFromChange(event.target.value)}
          InputLabelProps={{ shrink: true }}
          fullWidth
        />
        <TextField
          type="date"
          size="small"
          label="إلى"
          value={to}
          onChange={(event) => onToChange(event.target.value)}
          InputLabelProps={{ shrink: true }}
          fullWidth
        />
        <Button
          variant="outlined"
          onClick={onRefresh}
          disabled={loading || !from || !to}
          startIcon={<RefreshRounded />}
          sx={{ whiteSpace: "nowrap" }}
        >
          تحديث
        </Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress size={28} />
        </Box>
      ) : rows.length === 0 ? (
        <Typography
          variant="body2"
          color="text.secondary"
          textAlign="center"
          sx={{ py: 4 }}
        >
          مفيش مناوبات في الفترة دي.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {rows.map((row, index) => {
            const teacherNames = getHistoryTeacherNames(row);
            const rowDate = row?.date ?? row?.day ?? "—";

            return (
              <Paper
                key={row?._id || `${rowDate}-${index}`}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: 2 }}
              >
                <Typography variant="body2" fontWeight={700} sx={{ mb: 0.75 }}>
                  {rowDate}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.75}>
                  {teacherNames.length > 0 ? (
                    teacherNames.map((name, teacherIndex) => (
                      <Chip
                        key={`${name}-${teacherIndex}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                        label={name}
                      />
                    ))
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      بدون مناوبين
                    </Typography>
                  )}
                </Stack>
                {row?.notes && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mt: 0.75, display: "block" }}
                  >
                    {row.notes}
                  </Typography>
                )}
              </Paper>
            );
          })}
        </Stack>
      )}
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>إغلاق</Button>
    </DialogActions>
  </Dialog>
);
