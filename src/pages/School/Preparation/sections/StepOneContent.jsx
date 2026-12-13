import {
  AddRounded,
  AutoStoriesRounded,
  DeleteOutlineRounded,
  EditNoteRounded,
  LinkRounded,
  SearchRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { getName, normalizeId } from "../structuredPreparation.logic";
import { FieldLabel, SectionCard } from "./PreparationPrimitives";

const StepOneContent = ({
  form,
  editable,
  suggestedObjectives,
  librarySearch,
  libraryLoading,
  selectedLibraryItems,
  filteredLibraryItems,
  onUpdateForm,
  onUpdateObjective,
  onDeleteObjective,
  onAddObjective,
  onLibrarySearchChange,
  onOpenLibraryDialog,
  onToggleLibraryItem,
}) => (
  <>
    <SectionCard
      title="المعلومات الأساسية"
      subtitle="اكتب ما سيبدأ به الطالب وما يحتاج معرفته قبل الشرح."
      icon={<AutoStoriesRounded />}
    >
      <Grid container spacing={1.2}>
        <Grid item xs={12} md={6}>
          <FieldLabel studentVisible>التهيئة</FieldLabel>
          <TextField
            fullWidth
            multiline
            minRows={4}
            disabled={!editable}
            value={form.warmup}
            onChange={(event) => onUpdateForm({ warmup: event.target.value })}
            placeholder="أهلاً بكم في درسنا اليوم..."
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FieldLabel studentVisible>مفردات الدرس</FieldLabel>
          <TextField
            fullWidth
            multiline
            minRows={4}
            disabled={!editable}
            value={form.vocabulary}
            onChange={(event) =>
              onUpdateForm({ vocabulary: event.target.value })
            }
            placeholder="المفاهيم والمصطلحات التي يقدمها الدرس"
          />
        </Grid>
      </Grid>
    </SectionCard>

    <SectionCard
      id="objectives-section"
      title={form.lessonTitle || "أهداف الدرس"}
      subtitle="الأهداف التي سيكتسبها الطالب في الدرس"
      icon={<EditNoteRounded />}
    >
      <FieldLabel studentVisible required>
        الأهداف التي سيكتسبها الطالب في الدرس
      </FieldLabel>
      {suggestedObjectives && (
        <Alert severity="info" sx={{ mb: 1, borderRadius: "12px", fontSize: 11 }}>
          مقترحة من تحضير سابق لنفس الدرس — عدّلي أو احذفي بحرية
        </Alert>
      )}
      <Stack spacing={0.75}>
        {form.objectives.map((objective, index) => (
          <Stack
            direction="row"
            alignItems="center"
            gap={0.6}
            key={`objective-${index}`}
          >
            <TextField
              fullWidth
              size="small"
              disabled={!editable}
              value={objective}
              onChange={(event) => onUpdateObjective(index, event.target.value)}
              placeholder={`الهدف ${index + 1}`}
            />
            {editable && (
              <IconButton
                onClick={() => onDeleteObjective(index)}
                sx={{ color: "var(--color-danger)" }}
              >
                <DeleteOutlineRounded />
              </IconButton>
            )}
          </Stack>
        ))}
        {editable && (
          <Button
            type="button"
            startIcon={<AddRounded />}
            onClick={onAddObjective}
            sx={{
              alignSelf: "flex-start",
              fontWeight: 900,
              textTransform: "none",
            }}
          >
            إضافة هدف
          </Button>
        )}
      </Stack>
    </SectionCard>

    <SectionCard
      id="digital-content-section"
      title="المحتوى الرقمي المرتبط بالدرس"
      subtitle="اختر من مكتبة المدرسة، أو أضف رابطًا أو ملفًا دون مغادرة التحضير."
      icon={<LinkRounded />}
    >
      <FieldLabel studentVisible required>
        المحتوى الرقمي المرتبط بالدرس
      </FieldLabel>
      <Stack direction={{ xs: "column", sm: "row" }} gap={0.8} mb={1}>
        <TextField
          fullWidth
          size="small"
          value={librarySearch}
          onChange={(event) => onLibrarySearchChange(event.target.value)}
          placeholder="ابحث في مكتبة المادة"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        {editable && (
          <Button
            type="button"
            variant="outlined"
            startIcon={<AddRounded />}
            onClick={onOpenLibraryDialog}
            sx={{ whiteSpace: "nowrap", fontWeight: 900, textTransform: "none" }}
          >
            أضف رابط أو ملف
          </Button>
        )}
      </Stack>

      {selectedLibraryItems.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={0.6} mb={1}>
          {selectedLibraryItems.map((item) => {
            const id = normalizeId(item);
            return (
              <Chip
                key={id}
                label={getName(item, "محتوى")}
                onDelete={editable ? () => onToggleLibraryItem(id) : undefined}
                sx={{ fontWeight: 800 }}
              />
            );
          })}
        </Stack>
      )}

      {libraryLoading ? (
        <CircularProgress size={24} />
      ) : filteredLibraryItems.length ? (
        <Stack spacing={0.6} sx={{ maxHeight: 260, overflowY: "auto" }}>
          {filteredLibraryItems.map((item) => {
            const id = normalizeId(item);
            const selected = form.digitalContentIds.includes(id);
            return (
              <Paper
                key={id}
                variant="outlined"
                sx={{ p: 0.8, borderRadius: "12px" }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={1}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      noWrap
                      sx={{
                        color: "var(--color-navy-deep)",
                        fontWeight: 850,
                        fontSize: 11.5,
                      }}
                    >
                      {getName(item, "محتوى رقمي")}
                    </Typography>
                    <Typography
                      noWrap
                      sx={{ color: "var(--color-muted)", fontSize: 9.5 }}
                    >
                      {item?.link ||
                        item?.url ||
                        item?.fileName ||
                        item?.filename ||
                        "عنصر من مكتبة المدرسة"}
                    </Typography>
                  </Box>
                  <Button
                    type="button"
                    disabled={!editable}
                    onClick={() => onToggleLibraryItem(id)}
                    variant={selected ? "contained" : "outlined"}
                    size="small"
                    sx={{ minWidth: 38, fontWeight: 900 }}
                  >
                    {selected ? "−" : "+"}
                  </Button>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      ) : (
        <Alert severity="info" sx={{ borderRadius: "12px" }}>
          لا يوجد محتوى في مكتبة هذه المادة بعد. يمكنك إضافة أول رابط أو ملف من
          هنا.
        </Alert>
      )}
    </SectionCard>
  </>
);

export default StepOneContent;
