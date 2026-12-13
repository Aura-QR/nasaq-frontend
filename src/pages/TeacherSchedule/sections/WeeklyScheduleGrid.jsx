import { Fragment } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  CalendarMonthRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  MenuBookRounded,
  ScheduleRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import {
  DAYS,
  SLOT_LABELS,
  formatDayDate,
  formatWeekRange,
  getDateForDay,
  getLecturePreparationState,
  getPreparationId,
  isActivityLecture,
} from "../teacherSchedule.logic";

export default function WeeklyScheduleGrid({
  loading,
  weekStart,
  todayKey,
  isCurrentWeek,
  changeWeek,
  goToCurrentWeek,
  hasActiveFilters,
  clearFilters,
  enrichedLecturesCount,
  filteredLecturesCount,
  visibleCoverCount,
  displayedDays,
  scheduleSlots,
  lecturesByDay,
  coverSlotsByDay,
  onOpenPreparation,
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        width: "100%",
        maxWidth: 1280,
        mx: "auto",
        borderRadius: 2.5,
        borderColor: "#e5ebf0",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          px: { xs: 0.8, md: 1.05 },
          py: 0.7,
          borderBottom: "1px solid #dfe6ed",
          bgcolor: "#fbfcfd",
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="space-between"
          spacing={0.8}
        >
          <Box>
            <Typography sx={{ color: "#082a4b", fontWeight: 900, fontSize: 14 }}>
              الجدول الأسبوعي
            </Typography>
            <Typography sx={{ color: "#7f8c9b", fontSize: 10.5 }}>
              {formatWeekRange(weekStart)}
            </Typography>
          </Box>

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="center"
            spacing={0.55}
            sx={{
              p: 0.35,
              border: "1px solid #dde5ec",
              borderRadius: 2,
              bgcolor: "#fff",
            }}
          >
            <Button
              size="small"
              startIcon={<ChevronRightRounded />}
              onClick={() => changeWeek(-1)}
              sx={{
                minHeight: 29,
                px: 0.9,
                color: "#1f527c",
                fontWeight: 900,
                fontSize: 10.25,
              }}
            >
              الأسبوع السابق
            </Button>

            <Button
              size="small"
              variant={isCurrentWeek ? "contained" : "outlined"}
              onClick={goToCurrentWeek}
              disabled={isCurrentWeek}
              sx={{
                minHeight: 29,
                px: 1,
                fontWeight: 900,
                fontSize: 10.25,
                bgcolor: isCurrentWeek ? "#214f77" : undefined,
                "&:hover": { bgcolor: isCurrentWeek ? "#214f77" : undefined },
              }}
            >
              هذا الأسبوع
            </Button>

            <Button
              size="small"
              endIcon={<ChevronLeftRounded />}
              onClick={() => changeWeek(1)}
              sx={{
                minHeight: 29,
                px: 0.9,
                color: "#1f527c",
                fontWeight: 900,
                fontSize: 10.25,
              }}
            >
              الأسبوع القادم
            </Button>
          </Stack>

          <Stack direction="row" spacing={0.7} alignItems="center">
            <Chip
              size="small"
              icon={<CalendarMonthRounded />}
              label={
                isCurrentWeek
                  ? `اليوم: ${DAYS.find((day) => day.key === todayKey)?.label || ""}`
                  : "أسبوع مختلف"
              }
              sx={{
                bgcolor: isCurrentWeek ? "#edf5fb" : "#fff6df",
                color: isCurrentWeek ? "#1f527c" : "#986816",
                fontWeight: 800,
                "& .MuiChip-icon": {
                  color: isCurrentWeek ? "#1f527c" : "#986816",
                },
              }}
            />

            {hasActiveFilters && (
              <Button size="small" onClick={clearFilters} sx={{ fontWeight: 800 }}>
                مسح الفلاتر
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {loading ? (
        <Box sx={{ minHeight: 330, display: "grid", placeItems: "center" }}>
          <Stack alignItems="center" spacing={1.2}>
            <CircularProgress size={34} />
            <Typography sx={{ color: "#8c98a8", fontSize: 13 }}>
              جاري تحميل جدولك...
            </Typography>
          </Stack>
        </Box>
      ) : enrichedLecturesCount === 0 && visibleCoverCount === 0 ? (
        <Box
          sx={{
            minHeight: 330,
            display: "grid",
            placeItems: "center",
            px: 2,
            textAlign: "center",
          }}
        >
          <Stack alignItems="center" spacing={1.2}>
            <Box
              sx={{
                width: 66,
                height: 66,
                borderRadius: 3,
                bgcolor: "#fff3d8",
                color: "#b67a14",
                display: "grid",
                placeItems: "center",
              }}
            >
              <ScheduleRounded sx={{ fontSize: 34 }} />
            </Box>
            <Typography sx={{ color: "#082a4b", fontWeight: 900 }}>
              لا توجد حصص مرتبطة بحسابك
            </Typography>
            <Typography sx={{ color: "#98a3b2", fontSize: 13 }}>
              راجع إسنادات المعلم والجدول من حساب الإدارة.
            </Typography>
          </Stack>
        </Box>
      ) : filteredLecturesCount === 0 ? (
        <Box
          sx={{
            minHeight: 180,
            display: "grid",
            placeItems: "center",
            px: 2,
            textAlign: "center",
          }}
        >
          <Stack alignItems="center" spacing={1.2}>
            <WarningAmberRounded sx={{ fontSize: 38, color: "#ba821f" }} />
            <Typography sx={{ color: "#082a4b", fontWeight: 900 }}>
              لا توجد حصص مطابقة للفلاتر
            </Typography>
            <Button onClick={clearFilters}>عرض الجدول كاملًا</Button>
          </Stack>
        </Box>
      ) : (
        <Box sx={{ overflowX: "auto", p: { xs: 0.6, md: 0.85 }, bgcolor: "#f4f7fa" }}>
          <Box
            sx={{
              minWidth: {
                xs: `${90 + Math.max(displayedDays.length, 1) * 178}px`,
                md: `${96 + Math.max(displayedDays.length, 1) * 190}px`,
              },
              display: "grid",
              gridTemplateColumns: {
                xs: `90px repeat(${Math.max(displayedDays.length, 1)}, minmax(178px, 1fr))`,
                md: `96px repeat(${Math.max(displayedDays.length, 1)}, minmax(190px, 1fr))`,
              },
              border: "1px solid #d8e1e8",
              borderRadius: 2.5,
              overflow: "hidden",
              bgcolor: "#fff",
              boxShadow: "0 8px 24px rgba(20, 52, 79, .055)",
            }}
          >
            <Box
              sx={{
                minHeight: 54,
                px: 0.7,
                display: "grid",
                placeItems: "center",
                bgcolor: "#eef3f7",
                borderBottom: "1px solid #cfd9e3",
                borderLeft: "1px solid #cfd9e3",
              }}
            >
              <Typography sx={{ color: "#536b7f", fontWeight: 900, fontSize: 10.5 }}>
                الحصة
              </Typography>
            </Box>

            {displayedDays.map((day) => {
              const dayDate = getDateForDay(weekStart, day.jsDay);
              const isToday = isCurrentWeek && day.key === todayKey;

              return (
                <Box
                  key={`head-${day.key}`}
                  sx={{
                    minHeight: 54,
                    px: 0.9,
                    py: 0.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 0.5,
                    bgcolor: isToday ? "#214f77" : "#fbfcfd",
                    color: isToday ? "#fff" : "#143c5e",
                    borderBottom: "1px solid #cfd9e3",
                    borderLeft: "1px solid #cfd9e3",
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: 11.75, lineHeight: 1.2 }}>
                      {day.label}
                    </Typography>
                    <Typography
                      sx={{
                        mt: 0.15,
                        fontSize: 8.8,
                        color: isToday ? "rgba(255,255,255,.72)" : "#8e9aa8",
                      }}
                    >
                      {formatDayDate(dayDate)}
                    </Typography>
                  </Box>

                  {isToday ? (
                    <Chip
                      size="small"
                      label="اليوم"
                      sx={{
                        height: 18,
                        bgcolor: "rgba(255,255,255,.16)",
                        color: "#fff",
                        fontWeight: 900,
                        fontSize: 8.75,
                      }}
                    />
                  ) : null}
                </Box>
              );
            })}

            {scheduleSlots.map((slot) => (
              <Fragment key={`slot-row-${slot}`}>
                <Box
                  sx={{
                    minHeight: 84,
                    px: 0.6,
                    display: "grid",
                    placeItems: "center",
                    textAlign: "center",
                    bgcolor: "#f7f9fb",
                    borderBottom: "1px solid #dbe3e9",
                    borderLeft: "1px solid #dbe3e9",
                  }}
                >
                  <Stack spacing={0.35} alignItems="center">
                    <Box
                      sx={{
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "#e8f0f6",
                        color: "#25577f",
                        fontWeight: 900,
                        fontSize: 10,
                      }}
                    >
                      {slot}
                    </Box>
                    <Typography
                      sx={{
                        color: "#173d60",
                        fontWeight: 900,
                        fontSize: 9.6,
                        lineHeight: 1.2,
                      }}
                    >
                      {SLOT_LABELS[slot] || `الحصة ${slot}`}
                    </Typography>
                  </Stack>
                </Box>

                {displayedDays.map((day) => {
                  const lecture = (lecturesByDay.get(day.key) || []).find(
                    (item) => Number(item?.scheduleSlot) === Number(slot)
                  );
                  const cover = (coverSlotsByDay.get(day.key) || []).find(
                    (item) => Number(item?.slot) === Number(slot)
                  );
                  const isToday = isCurrentWeek && day.key === todayKey;

                  if (!lecture && !cover) {
                    return (
                      <Box
                        key={`${day.key}-${slot}-empty`}
                        sx={{
                          minHeight: 84,
                          display: "grid",
                          placeItems: "center",
                          bgcolor: isToday ? "#f7fbfe" : "#fff",
                          borderBottom: "1px solid #dbe3e9",
                          borderLeft: "1px solid #dbe3e9",
                        }}
                      >
                        <Typography sx={{ color: "#d0d6dc", fontSize: 14, fontWeight: 700 }}>
                          —
                        </Typography>
                      </Box>
                    );
                  }

                  return (
                    <Box
                      key={`${day.key}-${slot}`}
                      sx={{
                        minHeight: 84,
                        p: 0.45,
                        bgcolor: isToday ? "#f7fbfe" : "#fff",
                        borderBottom: "1px solid #dbe3e9",
                        borderLeft: "1px solid #dbe3e9",
                        transition: "background-color .16s ease",
                        "&:hover": { bgcolor: isToday ? "#f1f8fd" : "#fbfcfd" },
                      }}
                    >
                      <Stack spacing={0.45}>
                        {cover ? (
                          <Box
                            sx={{
                              border: "none",
                              borderRight: "3px solid #4f91bd",
                              borderRadius: 1,
                              bgcolor: "#f7fbfe",
                              px: 0.55,
                              py: 0.35,
                            }}
                          >
                            <Stack
                              direction="row"
                              alignItems="center"
                              justifyContent="space-between"
                              spacing={0.5}
                            >
                              <Typography
                                noWrap
                                sx={{
                                  minWidth: 0,
                                  color: "#173d60",
                                  fontWeight: 900,
                                  fontSize: 10.25,
                                }}
                              >
                                {cover?.subjectName || "حصة احتياطي"}
                              </Typography>
                              <Chip
                                size="small"
                                label="احتياطي"
                                sx={{
                                  height: 19,
                                  bgcolor: "#dfeef8",
                                  color: "#28658f",
                                  fontWeight: 900,
                                  fontSize: 8.5,
                                }}
                              />
                            </Stack>
                            <Typography
                              noWrap
                              sx={{ mt: 0.2, color: "#7b8f9f", fontSize: 8.75 }}
                            >
                              {[
                                cover?.className,
                                cover?.roomNumber ? `غرفة ${cover.roomNumber}` : "",
                              ]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </Typography>
                          </Box>
                        ) : null}

                        {lecture
                          ? (() => {
                              const prepState = getLecturePreparationState(lecture);
                              const hasPreparation = Boolean(
                                getPreparationId(lecture.schedulePreparation)
                              );
                              const isExcused = Boolean(lecture.scheduleExcusedByLeave);

                              return (
                                <Box
                                  sx={{
                                    height: "100%",
                                    minHeight: 74,
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                    borderRadius: 1.5,
                                    px: 0.7,
                                    py: 0.55,
                                    bgcolor: prepState.tint,
                                    boxShadow: `inset -3px 0 0 ${
                                      isExcused ? "#c58b20" : prepState.dot
                                    }`,
                                  }}
                                >
                                  <Stack spacing={0.2}>
                                    <Stack
                                      direction="row"
                                      alignItems="center"
                                      justifyContent="space-between"
                                      spacing={0.4}
                                    >
                                      <Typography
                                        noWrap
                                        sx={{
                                          minWidth: 0,
                                          color: "#082a4b",
                                          fontWeight: 900,
                                          fontSize: 10.2,
                                        }}
                                      >
                                        {lecture.scheduleSubject.label}
                                      </Typography>

                                      <Stack
                                        direction="row"
                                        spacing={0.3}
                                        alignItems="center"
                                        sx={{ flex: "0 0 auto" }}
                                      >
                                        <Box
                                          sx={{
                                            width: 7,
                                            height: 7,
                                            borderRadius: "50%",
                                            bgcolor: prepState.dot,
                                          }}
                                        />
                                        <Typography
                                          sx={{
                                            color: prepState.text,
                                            fontWeight: 900,
                                            fontSize: 8.15,
                                            whiteSpace: "nowrap",
                                          }}
                                        >
                                          {prepState.label}
                                        </Typography>
                                      </Stack>
                                    </Stack>

                                    <Typography
                                      noWrap
                                      sx={{ color: "#8a98a6", fontSize: 8.5 }}
                                    >
                                      {lecture.scheduleClassLabel}
                                    </Typography>
                                  </Stack>

                                  <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={0.45}
                                    sx={{ mt: 0.45 }}
                                  >
                                    <Button
                                      size="small"
                                      variant="text"
                                      startIcon={<MenuBookRounded />}
                                      disabled={isActivityLecture(lecture)}
                                      onClick={() => onOpenPreparation(lecture)}
                                      sx={{
                                        minHeight: 23,
                                        px: 0.45,
                                        borderRadius: 1,
                                        fontWeight: 900,
                                        fontSize: 8.3,
                                        color: hasPreparation ? "#188064" : "#a66e12",
                                        "& .MuiButton-startIcon": { mr: 0.25, ml: 0.25 },
                                        "&:hover": {
                                          bgcolor: hasPreparation
                                            ? "rgba(24,128,100,.06)"
                                            : "rgba(207,146,33,.08)",
                                        },
                                      }}
                                    >
                                      {prepState.key === "none"
                                        ? "إضافة تحضير"
                                        : prepState.key === "sent"
                                          ? "عرض التحضير"
                                          : "أكمل التحضير"}
                                    </Button>
                                  </Stack>
                                </Box>
                              );
                            })()
                          : null}
                      </Stack>
                    </Box>
                  );
                })}
              </Fragment>
            ))}
          </Box>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="flex-start"
            sx={{ pt: 0.65, px: 0.4, color: "#8795a2" }}
          >
            <Stack direction="row" spacing={0.4} alignItems="center">
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#25906a" }} />
              <Typography sx={{ fontSize: 8.8 }}>تم التحضير</Typography>
            </Stack>
            <Stack direction="row" spacing={0.4} alignItems="center">
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#cf9221" }} />
              <Typography sx={{ fontSize: 8.8 }}>تحتاج تحضير</Typography>
            </Stack>
            {visibleCoverCount > 0 ? (
              <Stack direction="row" spacing={0.4} alignItems="center">
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#4f91bd" }} />
                <Typography sx={{ fontSize: 8.8 }}>احتياطي</Typography>
              </Stack>
            ) : null}
          </Stack>
        </Box>
      )}
    </Paper>
  );
}
