import { MenuBookRounded } from "@mui/icons-material";
import { Alert, Grid, MenuItem, TextField, Typography } from "@mui/material";

import {
  getLectureLabel,
  getName,
  normalizeId,
} from "../structuredPreparation.logic";
import { SectionCard } from "./PreparationPrimitives";

const LessonPickerSection = ({
  canPickLecture,
  form,
  lectures,
  subject,
  grade,
  units,
  lessons,
  editable,
  curriculumLoading,
  curriculumMessage,
  onLectureChange,
  onUnitChange,
  onLessonSelect,
}) => (
  <SectionCard
    id="lesson-section"
    title="الدرس"
    subtitle="المادة والصف من الحصة الدراسية، ويمكنك اختيار الوحدة والدرس فقط."
    icon={<MenuBookRounded />}
  >
    {canPickLecture && (
      <TextField
        select
        fullWidth
        size="small"
        label="الحصة الدراسية"
        value={form.lecture}
        onChange={(event) => onLectureChange(event.target.value)}
        sx={{ mb: 1.2 }}
      >
        {lectures.map((item) => (
          <MenuItem key={normalizeId(item)} value={normalizeId(item)}>
            {getLectureLabel(item)}
          </MenuItem>
        ))}
      </TextField>
    )}

    {!form.lecture && (
      <Alert severity="info" sx={{ borderRadius: "12px" }}>
        اختر الحصة أولًا لعرض المنهج الخاص بالمادة والصف.
      </Alert>
    )}

    {form.lecture && (
      <Grid container spacing={1}>
        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            size="small"
            label="المادة"
            value={subject.name}
            disabled
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            select
            fullWidth
            size="small"
            label="الوحدة"
            value={form.unitId}
            disabled={!editable || curriculumLoading || !units.length}
            onChange={(event) => onUnitChange(event.target.value)}
          >
            {units.map((item) => (
              <MenuItem key={normalizeId(item)} value={normalizeId(item)}>
                {getName(item)}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            select
            fullWidth
            size="small"
            label="الدرس"
            value={form.lessonId}
            disabled={
              !editable || curriculumLoading || !form.unitId || !lessons.length
            }
            onChange={(event) => onLessonSelect(event.target.value)}
          >
            {lessons.map((item) => (
              <MenuItem key={normalizeId(item)} value={normalizeId(item)}>
                {getName(item)}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12}>
          <Typography sx={{ color: "var(--color-muted)", fontSize: 10 }}>
            الصف: <strong>{grade.name}</strong>
          </Typography>
        </Grid>
      </Grid>
    )}

    {curriculumMessage && (
      <Alert
        severity={units.length ? "info" : "warning"}
        sx={{ mt: 1, borderRadius: "12px" }}
      >
        {curriculumMessage}
      </Alert>
    )}
  </SectionCard>
);

export default LessonPickerSection;
