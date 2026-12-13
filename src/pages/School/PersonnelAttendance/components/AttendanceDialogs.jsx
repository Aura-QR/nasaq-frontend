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
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { DeleteOutlineRounded, SaveRounded } from "@mui/icons-material";

export function ManualAttendanceDialog({
  open,
  saving,
  onClose,
  onSubmit,
  form,
  setForm,
  today,
  directory,
  personFieldKey,
  getPersonId,
  getPersonName,
  personLabel,
  personPlaceholder,
  allowManualCheckOut,
  excludedPersonId,
}) {
  const selectablePeople = excludedPersonId
    ? directory.filter((member) => getPersonId(member) !== excludedPersonId)
    : directory;

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="sm">
      <DialogTitle>تسجيل حضور يدوي</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 1.5, borderRadius: "12px" }}>
          السجل اليدوي لا يحمل تحقق GPS أو شبكة، وسيظهر مميزًا في التقارير باسم الإدارة التي سجّلته.
        </Alert>

        <Stack spacing={1.2}>
          <TextField
            select
            label={personLabel}
            value={form[personFieldKey] || ""}
            onChange={(event) =>
              setForm((previous) => ({ ...previous, [personFieldKey]: event.target.value }))
            }
            fullWidth
            required
          >
            <MenuItem value="" disabled>
              {personPlaceholder}
            </MenuItem>
            {selectablePeople.map((person, index) => (
              <MenuItem key={getPersonId(person) || index} value={getPersonId(person)}>
                {getPersonName(person)}
              </MenuItem>
            ))}
          </TextField>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: allowManualCheckOut ? "1fr 1fr 1fr" : "1fr 1fr",
              },
              gap: 1,
            }}
          >
            <TextField
              type="date"
              label="التاريخ"
              value={form.date}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, date: event.target.value }))
              }
              inputProps={{ max: today }}
              InputLabelProps={{ shrink: true }}
              required
            />
            <TextField
              type="time"
              label="وقت الحضور"
              value={form.checkInAt}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, checkInAt: event.target.value }))
              }
              InputLabelProps={{ shrink: true }}
              required
            />
            {allowManualCheckOut && (
              <TextField
                type="time"
                label="وقت الانصراف (اختياري)"
                value={form.checkOutAt || ""}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, checkOutAt: event.target.value }))
                }
                InputLabelProps={{ shrink: true }}
              />
            )}
          </Box>

          <TextField
            label="السبب / ملاحظات"
            value={form.notes}
            onChange={(event) =>
              setForm((previous) => ({ ...previous, notes: event.target.value }))
            }
            multiline
            minRows={2}
            placeholder="مثال: الجهاز لا يدعم تحديد الموقع"
            fullWidth
          />

          <Alert severity="info" sx={{ borderRadius: "12px" }}>
            سيتولى السيرفر تسجيل recordedBy تلقائيًا باسم الحساب الإداري الحالي.
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          إلغاء
        </Button>
        <Button
          onClick={onSubmit}
          disabled={saving}
          variant="contained"
          startIcon={saving ? <CircularProgress size={15} color="inherit" /> : <SaveRounded />}
        >
          حفظ السجل
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function EditAttendanceDialog({
  open,
  saving,
  onClose,
  onSubmit,
  form,
  setForm,
}) {
  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="xs">
      <DialogTitle>تعديل سجل الحضور</DialogTitle>
      <DialogContent>
        <Stack spacing={1.2} sx={{ pt: 0.5 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1,
            }}
          >
            <TextField
              type="time"
              label="وقت الحضور"
              value={form.checkInAt}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  checkInAt: event.target.value,
                }))
              }
              InputLabelProps={{ shrink: true }}
              fullWidth
            />

            <TextField
              type="time"
              label="وقت الانصراف"
              value={form.checkOutAt}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  checkOutAt: event.target.value,
                }))
              }
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Box>

          <Alert severity="info" sx={{ borderRadius: "12px" }}>
            عند تعديل وقت الحضور أو الانصراف سيعيد السيرفر حساب التأخير ومدة العمل تلقائيًا.
          </Alert>

          <TextField
            label="ملاحظات"
            value={form.notes}
            onChange={(event) =>
              setForm((previous) => ({ ...previous, notes: event.target.value }))
            }
            multiline
            minRows={2}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          إلغاء
        </Button>
        <Button
          onClick={onSubmit}
          variant="contained"
          disabled={saving}
          startIcon={saving ? <CircularProgress size={15} color="inherit" /> : <SaveRounded />}
        >
          حفظ التعديل
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function DeleteAttendanceDialog({
  open,
  saving,
  onClose,
  onConfirm,
  targetName,
}) {
  return (
    <Dialog open={open} onClose={() => !saving && onClose()}>
      <DialogTitle>حذف سجل الحضور؟</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: "#667085", fontSize: 12 }}>
          سيتم حذف سجل {targetName} نهائيًا.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          إلغاء
        </Button>
        <Button
          onClick={onConfirm}
          color="error"
          variant="contained"
          disabled={saving}
          startIcon={
            saving ? <CircularProgress size={15} color="inherit" /> : <DeleteOutlineRounded />
          }
        >
          حذف
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AbsenceDaysDialog({ absenceDays, onClose }) {
  return (
    <Dialog open={Boolean(absenceDays)} onClose={onClose} dir="rtl" fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 900 }}>أيام غياب: {absenceDays?.name}</DialogTitle>
      <DialogContent dividers>
        {absenceDays?.dates?.length ? (
          <Stack spacing={1}>
            {[...absenceDays.dates]
              .sort((a, b) => String(b.date).localeCompare(String(a.date)))
              .map((day) => (
                <Stack key={day.date} direction="row" alignItems="center" justifyContent="space-between">
                  <Typography fontWeight={700}>
                    {new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(new Date(`${day.date}T00:00:00Z`))}
                  </Typography>
                  <Chip
                    size="small"
                    label={day.excused ? "بعذر" : "بدون عذر"}
                    sx={{
                      fontWeight: 800,
                      color: day.excused ? "#237449" : "#A44343",
                      backgroundColor: day.excused
                        ? "rgba(116,201,154,.17)"
                        : "rgba(201,79,79,.12)",
                    }}
                  />
                </Stack>
              ))}
          </Stack>
        ) : (
          <Typography color="text.secondary">لا توجد أيام غياب في هذه الفترة</Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>إغلاق</Button>
      </DialogActions>
    </Dialog>
  );
}
