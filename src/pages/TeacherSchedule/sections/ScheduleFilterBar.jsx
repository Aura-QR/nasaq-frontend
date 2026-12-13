import { Box, InputAdornment, MenuItem, Paper, TextField } from "@mui/material";
import { SearchRounded } from "@mui/icons-material";

export default function ScheduleFilterBar({
  search,
  setSearch,
  subjectFilter,
  setSubjectFilter,
  classFilter,
  setClassFilter,
  preparationFilter,
  setPreparationFilter,
  subjectOptions,
  classOptions,
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2,
        borderColor: "#e5ebf0",
        p: 0.55,
        mb: 0.65,
        "& .MuiInputBase-root": { minHeight: 34, fontSize: 10.75 },
        "& .MuiInputLabel-root": { fontSize: 10.25 },
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(260px, 1fr) 220px 220px 210px",
          },
          gap: 0.5,
        }}
      >
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="ابحث بالمادة أو الفصل أو رقم الحصة"
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRounded sx={{ color: "#7d8794" }} />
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

        <TextField
          select
          label="حالة التحضير"
          value={preparationFilter}
          onChange={(event) => setPreparationFilter(event.target.value)}
          size="small"
        >
          <MenuItem value="all">كل الحصص</MenuItem>
          <MenuItem value="prepared">تم التحضير</MenuItem>
          <MenuItem value="draft">مسودة</MenuItem>
          <MenuItem value="unprepared">تحتاج تحضير</MenuItem>
        </TextField>
      </Box>
    </Paper>
  );
}
