import {
  CheckCircleRounded,
  FactCheckRounded,
  InfoOutlined,
  TuneRounded,
} from "@mui/icons-material";
import {
  Box,
  Chip,
  Divider,
  Paper,
  Slider,
  Stack,
  Typography,
} from "@mui/material";

import Input from "@/components/Input/Input";
import { QUICK_VALUES } from "../schoolSettings.logic";

const PassingGradeSection = ({
  register,
  errors,
  currentValue,
  savedPassingGrade,
  hasChanges,
  onUpdateGrade,
}) => (
  <>
    <Box
      sx={{
        px: { xs: 1.4, md: 1.8 },
        py: 1.25,
        display: "flex",
        alignItems: "center",
        gap: 1,
        background:
          "linear-gradient(135deg, rgba(36,74,112,0.035), rgba(255,255,255,0.85))",
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          color: "var(--color-gold-dark)",
          backgroundColor: "var(--color-gold-soft)",
          borderRadius: "12px",
        }}
      >
        <FactCheckRounded />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: { xs: "15px", md: "17px" },
            fontWeight: 900,
          }}
        >
          درجة النجاح الافتراضية
        </Typography>

        <Typography
          sx={{
            mt: 0.15,
            color: "var(--color-muted)",
            fontSize: "10px",
            lineHeight: 1.65,
          }}
        >
          تُستخدم فقط عندما لا تكون للمادة درجة نجاح خاصة داخل توزيع الدرجات.
        </Typography>
      </Box>
    </Box>

    <Divider sx={{ borderColor: "rgba(36,74,112,0.07)" }} />

    <Box
      sx={{
        p: { xs: 1.35, md: 1.8 },
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          md: "minmax(0, 1.2fr) minmax(280px, 0.75fr)",
        },
        gap: 1.25,
        alignItems: "stretch",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.25, md: 1.5 },
          border: "1px solid rgba(36,74,112,0.09)",
          borderRadius: "15px",
          backgroundColor: "var(--color-white)",
        }}
      >
        <Stack spacing={1.25}>
          <Box
            sx={{
              "& .MuiFormControl-root": {
                width: "100%",
                margin: 0,
              },
              "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
                minHeight: 46,
                backgroundColor: "var(--color-white)",
                borderRadius: "12px",
              },
            }}
          >
            <Input
              register={register}
              registerName="defaultPassingGrade"
              error={errors.defaultPassingGrade?.message}
              label="درجة النجاح"
              required
              type="number"
              valueAsNumber
              inputProps={{
                min: 0,
                max: 100,
                step: 1,
              }}
            />
          </Box>

          <Box sx={{ px: 0.5 }}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 0.2 }}
            >
              <Typography
                sx={{
                  color: "var(--color-muted)",
                  fontSize: "9.5px",
                  fontWeight: 700,
                }}
              >
                0
              </Typography>

              <Typography
                sx={{
                  color: "var(--color-navy-deep)",
                  fontSize: "10px",
                  fontWeight: 800,
                }}
              >
                حرّكي المؤشر أو اكتبي الدرجة
              </Typography>

              <Typography
                sx={{
                  color: "var(--color-muted)",
                  fontSize: "9.5px",
                  fontWeight: 700,
                }}
              >
                100
              </Typography>
            </Stack>

            <Slider
              value={currentValue}
              onChange={(_, value) => onUpdateGrade(value)}
              min={0}
              max={100}
              step={1}
              valueLabelDisplay="auto"
              sx={{
                color: "var(--color-gold)",
                py: 0.6,
                "& .MuiSlider-thumb": {
                  width: 17,
                  height: 17,
                  boxShadow: "0 3px 10px rgba(211,164,79,0.28)",
                },
                "& .MuiSlider-track": { border: 0 },
                "& .MuiSlider-rail": { opacity: 0.18 },
              }}
            />
          </Box>

          <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.65}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              sx={{ ml: 0.4 }}
            >
              <TuneRounded
                sx={{ fontSize: 16, color: "var(--color-navy-light)" }}
              />
              <Typography
                sx={{
                  color: "var(--color-muted)",
                  fontSize: "9.5px",
                  fontWeight: 700,
                }}
              >
                اختيارات سريعة
              </Typography>
            </Stack>

            {QUICK_VALUES.map((value) => (
              <Chip
                key={value}
                label={`${value}%`}
                clickable
                onClick={() => onUpdateGrade(value)}
                sx={{
                  height: 28,
                  color:
                    currentValue === value
                      ? "var(--color-white)"
                      : "var(--color-navy)",
                  backgroundColor:
                    currentValue === value
                      ? "var(--color-navy)"
                      : "rgba(36,74,112,0.055)",
                  border: "1px solid rgba(36,74,112,0.08)",
                  fontSize: "10px",
                  fontWeight: 800,
                  "&:hover": {
                    backgroundColor:
                      currentValue === value
                        ? "var(--color-navy-dark)"
                        : "var(--color-gold-soft)",
                  },
                }}
              />
            ))}
          </Stack>

          <Stack
            direction="row"
            alignItems="center"
            spacing={0.65}
            sx={{
              p: 0.9,
              borderRadius: "11px",
              backgroundColor: "rgba(36,74,112,0.035)",
            }}
          >
            <InfoOutlined
              sx={{ fontSize: 16, color: "var(--color-navy-light)" }}
            />
            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "9.5px",
                lineHeight: 1.65,
              }}
            >
              القيمة المسموحة من 0 إلى 100. المواد التي لها درجة نجاح خاصة تستخدم
              درجتها أولًا.
            </Typography>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.35, md: 1.55 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 1,
          border: "1px solid rgba(116,201,154,0.25)",
          borderRadius: "15px",
          background:
            "linear-gradient(145deg, rgba(232,247,239,0.9), rgba(255,255,255,0.96))",
        }}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={0.8}>
            <CheckCircleRounded sx={{ color: "#27966f", fontSize: 21 }} />
            <Typography
              sx={{
                color: "var(--color-navy-deep)",
                fontSize: "10.5px",
                fontWeight: 800,
              }}
            >
              الدرجة التي سيستخدمها النظام
            </Typography>
          </Stack>

          <Stack
            direction="row"
            alignItems="baseline"
            spacing={0.6}
            sx={{ mt: 1 }}
          >
            <Typography
              sx={{
                color: "#1f805f",
                fontSize: { xs: "34px", md: "42px" },
                lineHeight: 1,
                fontWeight: 950,
              }}
            >
              {currentValue}
            </Typography>
            <Typography
              sx={{ color: "#1f805f", fontSize: "13px", fontWeight: 900 }}
            >
              من 100
            </Typography>
          </Stack>
        </Box>

        <Box>
          <Box
            sx={{
              height: 7,
              overflow: "hidden",
              borderRadius: 99,
              backgroundColor: "rgba(39,150,111,0.12)",
            }}
          >
            <Box
              sx={{
                width: `${currentValue}%`,
                height: "100%",
                borderRadius: 99,
                background: "linear-gradient(90deg, #56b98f, #27966f)",
                transition: "width 180ms ease",
              }}
            />
          </Box>

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 0.9 }}
          >
            <Typography sx={{ color: "var(--color-muted)", fontSize: "9.5px" }}>
              المحفوظ حاليًا: {savedPassingGrade}
            </Typography>

            <Chip
              label={hasChanges ? "تغييرات غير محفوظة" : "الإعداد محفوظ"}
              size="small"
              sx={{
                height: 25,
                color: hasChanges ? "var(--color-gold-dark)" : "#1f805f",
                backgroundColor: hasChanges
                  ? "var(--color-gold-soft)"
                  : "rgba(39,150,111,0.1)",
                fontSize: "9px",
                fontWeight: 800,
              }}
            />
          </Stack>
        </Box>
      </Paper>
    </Box>
  </>
);

export default PassingGradeSection;
