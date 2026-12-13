import {
  AddRounded,
  AutoAwesomeRounded,
  DeleteOutlineRounded,
  SchoolRounded,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import Days from "@/utils/constants/Days";
import { getSubjectTone, normalizeDay } from "../lecturesList.logic";

export const MiniInfoChip = ({ icon, label }) => (
  <Chip
    icon={icon}
    label={label}
    size="small"
    sx={{
      height: 27,
      color: "var(--color-navy)",
      backgroundColor: "rgba(36,74,112,0.055)",
      border: "1px solid rgba(36,74,112,0.06)",
      fontSize: "8px",
      fontWeight: 800,
      "& .MuiChip-icon": {
        color: "var(--color-gold-dark)",
        fontSize: 14,
      },
    }}
  />
);

const ScheduleHeaderCell = ({ children }) => (
  <Box
    sx={{
      minHeight: 44,
      px: 0.8,
      display: "grid",
      placeItems: "center",
      color: "var(--color-navy-deep)",
      background: "linear-gradient(135deg, #F5F8FC, #EDF2F7)",
      borderBottom: "1px solid rgba(36,74,112,0.08)",
      borderLeft: "1px solid rgba(36,74,112,0.07)",
      fontSize: "10px",
      fontWeight: 900,
      textAlign: "center",
    }}
  >
    {children}
  </Box>
);

const ScheduleCell = ({
  lecture,
  extraCount,
  highlighted,
  canAdd,
  canEdit,
  canDelete,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const hasLecture = Boolean(lecture?.id);
  const tone = getSubjectTone(lecture?.subjectId || lecture?.subject);

  const handleCellClick = () => {
    if (hasLecture && canEdit) {
      onEdit();
      return;
    }

    if (!hasLecture && canAdd) {
      onAdd();
    }
  };

  return (
    <Box
      role={hasLecture || canAdd ? "button" : undefined}
      tabIndex={hasLecture || canAdd ? 0 : undefined}
      onClick={handleCellClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleCellClick();
        }
      }}
      sx={{
        position: "relative",
        minHeight: 96,
        p: 0.55,
        display: "flex",
        alignItems: "stretch",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.76)",
        borderBottom: "1px solid rgba(36,74,112,0.07)",
        borderLeft: "1px solid rgba(36,74,112,0.07)",
        cursor:
          (hasLecture && canEdit) || (!hasLecture && canAdd)
            ? "pointer"
            : "default",
        transition: "background-color 160ms ease, box-shadow 160ms ease",
        "&:hover": {
          backgroundColor: hasLecture
            ? "rgba(251,240,216,0.36)"
            : canAdd
              ? "rgba(36,74,112,0.035)"
              : undefined,
          boxShadow:
            (hasLecture && canEdit) || (!hasLecture && canAdd)
              ? "inset 0 0 0 2px rgba(211,164,79,0.12)"
              : "none",
        },
      }}
    >
      {hasLecture ? (
        <Box
          sx={{
            width: "100%",
            minWidth: 0,
            p: 0.85,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            borderRadius: "11px",
            backgroundColor: tone.bg,
            border: `1px solid ${tone.border}`,
            borderRight: `3px solid ${tone.accent}`,
            opacity: highlighted ? 1 : 0.28,
            transition: "opacity 160ms ease, transform 160ms ease",
            "& .lecture-delete-action": {
              opacity: 0,
              transform: "scale(0.92)",
              transition: "opacity 140ms ease, transform 140ms ease",
            },
            "&:hover": {
              opacity: 1,
              transform: canEdit ? "translateY(-1px)" : "none",
            },
            "&:hover .lecture-delete-action": {
              opacity: 1,
              transform: "scale(1)",
            },
          }}
        >
          {canDelete && (
            <Tooltip title="حذف الحصة">
              <IconButton
                className="lecture-delete-action"
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete();
                }}
                sx={{
                  position: "absolute",
                  top: 5,
                  left: 5,
                  width: 25,
                  height: 25,
                  color: "#D76760",
                  backgroundColor: "rgba(255,255,255,0.82)",
                  "&:hover": { backgroundColor: "#FFF0EF" },
                }}
              >
                <DeleteOutlineRounded sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          )}

          <Typography
            title={lecture.subject}
            sx={{
              pr: 0.2,
              pl: canDelete ? 3.1 : 0.2,
              color: "var(--color-navy-deep)",
              fontSize: "10.5px",
              fontWeight: 900,
              lineHeight: 1.45,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {lecture.subject}
          </Typography>

          <Typography
            title={lecture.teacherName}
            sx={{
              mt: 0.45,
              color: "var(--color-muted)",
              fontSize: "8px",
              fontWeight: 700,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {lecture.teacherName}
          </Typography>

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mt: 0.8 }}
          >
            {extraCount > 0 ? (
              <Chip
                label={`+${extraCount}`}
                size="small"
                sx={{
                  height: 22,
                  fontSize: "7px",
                  fontWeight: 900,
                  color: "var(--color-navy)",
                  backgroundColor: "rgba(255,255,255,0.72)",
                }}
              />
            ) : (
              <Box />
            )}

            <Box />
          </Stack>
        </Box>
      ) : canAdd ? (
        <Stack
          alignItems="center"
          justifyContent="center"
          spacing={0.5}
          sx={{
            width: "100%",
            minHeight: 82,
            color: "var(--color-muted)",
            border: "1px dashed rgba(36,74,112,0.16)",
            borderRadius: "13px",
            transition:
              "border-color 160ms ease, background-color 160ms ease, color 160ms ease",
            "&:hover": {
              color: "var(--color-navy)",
              borderColor: "rgba(211,164,79,0.48)",
              backgroundColor: "rgba(251,240,216,0.30)",
            },
          }}
        >
          <Box
            sx={{
              width: 28,
              height: 28,
              display: "grid",
              placeItems: "center",
              borderRadius: "10px",
              backgroundColor: "rgba(36,74,112,0.055)",
            }}
          >
            <AddRounded sx={{ fontSize: 18 }} />
          </Box>

          <Typography sx={{ fontSize: "8px", fontWeight: 800 }}>
            إضافة حصة
          </Typography>
        </Stack>
      ) : (
        <Box
          sx={{
            width: "100%",
            minHeight: 82,
            borderRadius: "13px",
            backgroundColor: "rgba(36,74,112,0.02)",
          }}
        />
      )}
    </Box>
  );
};

const ScheduleDayRow = ({
  day,
  scheduleMap,
  slots,
  availableCount,
  permissions,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const dayId = normalizeDay(day?.id);

  return (
    <>
      <Box
        sx={{
          minHeight: 96,
          px: 0.8,
          display: "grid",
          placeItems: "center",
          color: "var(--color-navy-deep)",
          backgroundColor: "rgba(36,74,112,0.035)",
          borderBottom: "1px solid rgba(36,74,112,0.07)",
          borderLeft: "1px solid rgba(36,74,112,0.07)",
          textAlign: "center",
        }}
      >
        <Stack spacing={0.2} alignItems="center">
          <Typography sx={{ fontSize: "10.5px", fontWeight: 900 }}>
            {day?.day || "—"}
          </Typography>

          <Typography sx={{ color: "var(--color-muted)", fontSize: "7.5px" }}>
            يوم دراسي
          </Typography>
        </Stack>
      </Box>

      {slots.map((slotItem) => {
        const slotId = Number(slotItem?.id) || 0;
        const key = `${dayId}:${slotId}`;
        const cellLectures = scheduleMap.get(key) || [];
        const lecture = cellLectures[0] || null;
        const isHighlighted = true;
        const isAvailable = slotId <= Number(availableCount || 0);

        if (!isAvailable) {
          return (
            <Box
              key={slotItem.id}
              sx={{
                minHeight: 96,
                borderBottom: "1px solid rgba(36,74,112,0.07)",
                borderLeft: "1px solid rgba(36,74,112,0.07)",
                backgroundColor: "rgba(36,74,112,0.025)",
                display: "grid",
                placeItems: "center",
                color: "var(--color-muted)",
                fontSize: "8px",
              }}
            >
              غير متاحة
            </Box>
          );
        }

        return (
          <ScheduleCell
            key={slotItem.id}
            lecture={lecture}
            extraCount={Math.max(0, cellLectures.length - 1)}
            highlighted={isHighlighted}
            canAdd={permissions.add}
            canEdit={permissions.edit}
            canDelete={permissions.delete}
            onAdd={() => onAdd(day.id, slotId)}
            onEdit={() => onEdit(lecture?.id)}
            onDelete={() => onDelete(lecture?.id)}
          />
        );
      })}
    </>
  );
};

const SchedulePlaceholder = ({ title, description }) => (
  <Box
    sx={{
      minHeight: 220,
      px: { xs: 1.5, md: 2.4 },
      py: 2.2,
      display: "grid",
      placeItems: "center",
      textAlign: "center",
      background:
        "linear-gradient(180deg, rgba(255,255,255,0.55), rgba(251,240,216,0.16))",
    }}
  >
    <Paper
      elevation={0}
      sx={{
        width: "100%",
        maxWidth: 720,
        p: { xs: 2, md: 2.5 },
        border: "1px dashed rgba(36,74,112,0.16)",
        borderRadius: "20px",
        backgroundColor: "rgba(255,255,255,0.72)",
      }}
    >
      <Stack alignItems="center" spacing={1}>
        <Box
          sx={{
            width: 62,
            height: 62,
            display: "grid",
            placeItems: "center",
            borderRadius: "18px",
            color: "var(--color-gold-dark)",
            backgroundColor: "var(--color-gold-soft)",
            border: "1px solid rgba(211,164,79,0.22)",
          }}
        >
          <AutoAwesomeRounded />
        </Box>

        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: { xs: "15px", md: "17px" },
            fontWeight: 900,
          }}
        >
          {title}
        </Typography>

        <Typography
          sx={{
            maxWidth: 470,
            color: "var(--color-muted)",
            fontSize: "9.5px",
            lineHeight: 1.8,
          }}
        >
          {description}
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={0.8}
          sx={{ pt: 0.6, width: "100%", maxWidth: 560 }}
        >
          {[
            { number: "1", title: "اختر الفصل", text: "من خانة الفصل بالأعلى" },
            { number: "2", title: "حدد الترم", text: "سيتم اقتراح الترم تلقائياً" },
            { number: "3", title: "ابدأ الإضافة", text: "اضغط + داخل أي خانة فارغة" },
          ].map((step) => (
            <Box
              key={step.number}
              sx={{
                flex: 1,
                minWidth: 0,
                p: 1.1,
                borderRadius: "14px",
                backgroundColor: "rgba(36,74,112,0.035)",
                border: "1px solid rgba(36,74,112,0.055)",
              }}
            >
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  mx: "auto",
                  mb: 0.55,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "9px",
                  color: "var(--color-white)",
                  background:
                    "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                  fontSize: "9px",
                  fontWeight: 900,
                }}
              >
                {step.number}
              </Box>

              <Typography
                sx={{
                  color: "var(--color-navy-deep)",
                  fontSize: "9px",
                  fontWeight: 900,
                }}
              >
                {step.title}
              </Typography>

              <Typography
                sx={{
                  mt: 0.25,
                  color: "var(--color-muted)",
                  fontSize: "7.5px",
                  lineHeight: 1.55,
                }}
              >
                {step.text}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Stack>
    </Paper>
  </Box>
);

const ScheduleLoading = () => (
  <Box sx={{ minHeight: 250, display: "grid", placeItems: "center" }}>
    <Stack alignItems="center" spacing={1}>
      <CircularProgress size={30} sx={{ color: "var(--color-gold-dark)" }} />
      <Typography
        sx={{ color: "var(--color-muted)", fontSize: "9px", fontWeight: 700 }}
      >
        جاري تحميل الجدول...
      </Typography>
    </Stack>
  </Box>
);

const ScheduleGridSection = ({
  selectedClassLabel,
  readyForSchedule,
  permissions,
  classFilter,
  termsLoading,
  termId,
  loading,
  visibleSlots,
  scheduleMap,
  dayPeriodCounts,
  effectivePeriodsPerDay,
  onOpenAutomationCurrent,
  onAdd,
  onEdit,
  onDelete,
}) => (
  <Paper
    elevation={0}
    sx={{
      overflow: "hidden",
      border: "1px solid rgba(36,74,112,0.08)",
      borderRadius: "18px",
      backgroundColor: "var(--color-cream)",
      boxShadow: "0 10px 24px rgba(18,47,77,0.045)",
    }}
  >
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "stretch", sm: "center" }}
      justifyContent="space-between"
      gap={0.8}
      sx={{
        px: { xs: 1.3, md: 1.6 },
        py: 1,
        borderBottom: "1px solid rgba(36,74,112,0.07)",
        backgroundColor: "rgba(255,255,255,0.58)",
      }}
    >
      <Box>
        <Stack
          direction="row"
          spacing={0.6}
          alignItems="center"
          useFlexGap
          flexWrap="wrap"
        >
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: "14px",
              fontWeight: 900,
            }}
          >
            جدول الحصص
          </Typography>

          {selectedClassLabel && (
            <Tooltip title={selectedClassLabel} arrow>
              <Chip
                icon={<SchoolRounded />}
                label={selectedClassLabel}
                size="small"
                sx={{
                  maxWidth: { xs: 210, md: 300 },
                  height: 24,
                  color: "var(--color-navy)",
                  backgroundColor: "rgba(36,74,112,0.055)",
                  fontSize: "7.8px",
                  fontWeight: 800,
                  "& .MuiChip-label": {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                  "& .MuiChip-icon": { color: "var(--color-navy)", fontSize: 13 },
                }}
              />
            </Tooltip>
          )}
        </Stack>

        <Typography
          sx={{ mt: 0.2, color: "var(--color-muted)", fontSize: "8px" }}
        >
          اضغط على الخانة الفارغة لإضافة حصة، واضغط على الحصة لتعديلها.
        </Typography>
      </Box>

      {readyForSchedule && permissions.add && (
        <Button
          type="button"
          variant="text"
          startIcon={<AutoAwesomeRounded />}
          onClick={onOpenAutomationCurrent}
          sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            minHeight: 32,
            px: 1,
            color: "var(--color-navy)",
            fontSize: "8.5px",
            fontWeight: 900,
            textTransform: "none",
            "& .MuiButton-startIcon": { marginLeft: "5px", marginRight: 0 },
          }}
        >
          أدوات الإنشاء التلقائي
        </Button>
      )}
    </Stack>

    {!classFilter ? (
      <SchedulePlaceholder
        title="اختر الفصل لعرض الجدول"
        description="بمجرد اختيار الفصل سيظهر الترم المناسب والجدول مباشرة، ويمكنك بعدها إضافة الحصص أو استخدام الإنشاء التلقائي."
      />
    ) : termsLoading ? (
      <ScheduleLoading />
    ) : !termId ? (
      <SchedulePlaceholder
        title="لا يوجد ترم متاح لهذا الفصل"
        description="تم اختيار الفصل، لكن لم يتم العثور على ترم مرتبط بالسنة الدراسية الخاصة به."
      />
    ) : loading ? (
      <ScheduleLoading />
    ) : (
      <Box sx={{ width: "100%", overflowX: "auto" }}>
        <Box
          sx={{
            minWidth: Math.max(960, 92 + visibleSlots.length * 112),
            display: "grid",
            gridTemplateColumns: `92px repeat(${visibleSlots.length}, minmax(112px, 1fr))`,
            direction: "rtl",
          }}
        >
          <ScheduleHeaderCell>اليوم</ScheduleHeaderCell>

          {visibleSlots.map((slotItem) => (
            <ScheduleHeaderCell key={slotItem.id}>
              {slotItem.name || `الحصة ${slotItem.id}`}
            </ScheduleHeaderCell>
          ))}

          {Days.map((day) => (
            <ScheduleDayRow
              key={day.id}
              day={day}
              scheduleMap={scheduleMap}
              slots={visibleSlots}
              availableCount={
                dayPeriodCounts[normalizeDay(day.id)] ?? effectivePeriodsPerDay
              }
              permissions={permissions}
              onAdd={onAdd}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </Box>
      </Box>
    )}
  </Paper>
);

export default ScheduleGridSection;
