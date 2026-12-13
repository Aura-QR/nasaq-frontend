import {
  AccessTimeRounded,
  AddRounded,
  GpsFixedRounded,
  InfoOutlined,
  LocationOnRounded,
  MyLocationRounded,
  RouterRounded,
  WifiFindRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Slider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const AttendanceLocationSection = ({
  canEditAttendanceSettings,
  currentLocationIsValid,
  currentLocationLat,
  currentLocationLng,
  currentRadius,
  currentTimezone,
  currentNetworkIps,
  newIp,
  saving,
  locating,
  detectingIp,
  onSetFieldValue,
  onUseMyLocation,
  onDetectIp,
  onNewIpChange,
  onAddManualIp,
  onRemoveNetworkIp,
}) => (
  <>
    <Box
      sx={{
        px: { xs: 1.4, md: 1.8 },
        py: 1.25,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1,
        background:
          "linear-gradient(135deg, rgba(36,74,112,0.035), rgba(255,255,255,0.9))",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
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
          <LocationOnRounded />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: { xs: "15px", md: "17px" },
              fontWeight: 900,
            }}
          >
            إعدادات الحضور والموقع
          </Typography>
          <Typography
            sx={{
              mt: 0.15,
              color: "var(--color-muted)",
              fontSize: "10px",
              lineHeight: 1.65,
            }}
          >
            يتم ضبط موقع المدرسة ونطاق التحقق والشبكة والمنطقة الزمنية هنا مرة
            واحدة، وتستخدمها أنظمة حضور المعلمين والإداريين والمشرفين.
          </Typography>
        </Box>
      </Stack>

      <Chip
        label={
          currentLocationIsValid ? "موقع المدرسة مضبوط" : "موقع المدرسة غير مضبوط"
        }
        size="small"
        sx={{
          height: 29,
          color: currentLocationIsValid ? "#1f805f" : "#9a681d",
          backgroundColor: currentLocationIsValid
            ? "rgba(39,150,111,0.1)"
            : "var(--color-gold-soft)",
          border: currentLocationIsValid
            ? "1px solid rgba(39,150,111,0.18)"
            : "1px solid rgba(211,164,79,0.22)",
          fontSize: "9.5px",
          fontWeight: 800,
        }}
      />
    </Box>

    <Box
      inert={!canEditAttendanceSettings}
      sx={{
        p: { xs: 1.35, md: 1.8 },
        opacity: canEditAttendanceSettings ? 1 : 0.6,
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "minmax(0,1.15fr) minmax(300px,.85fr)",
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
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            gap={1}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <GpsFixedRounded
                  sx={{ color: "var(--color-gold-dark)", fontSize: 20 }}
                />
                <Typography
                  sx={{
                    color: "var(--color-navy-deep)",
                    fontSize: "12px",
                    fontWeight: 900,
                  }}
                >
                  موقع المدرسة
                </Typography>
              </Stack>
              <Typography
                sx={{
                  mt: 0.25,
                  color: "var(--color-muted)",
                  fontSize: "9.5px",
                  lineHeight: 1.7,
                }}
              >
                الموقع ده هو المرجع الوحيد للتحقق من حضور كل الفئات.
              </Typography>
            </Box>

            <Button
              type="button"
              variant="outlined"
              onClick={onUseMyLocation}
              disabled={saving || locating}
              startIcon={
                locating ? <CircularProgress size={15} /> : <MyLocationRounded />
              }
              sx={{ borderRadius: "11px", whiteSpace: "nowrap" }}
            >
              {locating ? "جارٍ تحديد الموقع" : "استخدم موقعي الحالي"}
            </Button>
          </Stack>

          <Box
            sx={{
              mt: 1.3,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1,
            }}
          >
            <TextField
              label="Latitude"
              value={currentLocationLat || ""}
              onChange={(event) =>
                onSetFieldValue("locationLat", event.target.value, {
                  shouldDirty: true,
                })
              }
              type="number"
              inputProps={{ step: "any", min: -90, max: 90 }}
              disabled={saving}
              fullWidth
              size="small"
            />
            <TextField
              label="Longitude"
              value={currentLocationLng || ""}
              onChange={(event) =>
                onSetFieldValue("locationLng", event.target.value, {
                  shouldDirty: true,
                })
              }
              type="number"
              inputProps={{ step: "any", min: -180, max: 180 }}
              disabled={saving}
              fullWidth
              size="small"
            />
          </Box>

          {!currentLocationIsValid &&
          (String(currentLocationLat || "").trim() ||
            String(currentLocationLng || "").trim()) ? (
            <Alert
              severity="warning"
              sx={{ mt: 1, py: 0.2, borderRadius: "11px", fontSize: "9.5px" }}
            >
              أكمل الإحداثيات الصحيحة ولا تستخدم 0,0.
            </Alert>
          ) : null}

          <Box sx={{ mt: 1.6 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              gap={1}
            >
              <Typography
                sx={{
                  color: "var(--color-navy-deep)",
                  fontSize: "10.5px",
                  fontWeight: 800,
                }}
              >
                نصف قطر قبول تسجيل الحضور
              </Typography>
              <Chip
                label={`${Number.isFinite(currentRadius) ? currentRadius : 150} متر`}
                size="small"
                sx={{ height: 25, fontSize: "9px", fontWeight: 800 }}
              />
            </Stack>
            <Slider
              value={Number.isFinite(currentRadius) ? currentRadius : 150}
              onChange={(_, value) =>
                onSetFieldValue("checkInRadiusMeters", Number(value), {
                  shouldDirty: true,
                })
              }
              min={20}
              max={2000}
              step={10}
              disabled={saving}
              valueLabelDisplay="auto"
              sx={{ mt: 0.6, color: "var(--color-gold-dark)" }}
            />
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.25, md: 1.5 },
            border: "1px solid rgba(36,74,112,0.09)",
            borderRadius: "15px",
            backgroundColor: "var(--color-white)",
          }}
        >
          <Stack spacing={1.2}>
            <Box>
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <AccessTimeRounded
                  sx={{ color: "var(--color-gold-dark)", fontSize: 20 }}
                />
                <Typography
                  sx={{
                    color: "var(--color-navy-deep)",
                    fontSize: "12px",
                    fontWeight: 900,
                  }}
                >
                  المنطقة الزمنية
                </Typography>
              </Stack>
              <TextField
                value={currentTimezone}
                onChange={(event) =>
                  onSetFieldValue("timezone", event.target.value, {
                    shouldDirty: true,
                  })
                }
                label="Timezone"
                placeholder="Asia/Riyadh"
                disabled={saving}
                fullWidth
                size="small"
                sx={{ mt: 1 }}
              />
            </Box>

            <Divider sx={{ borderColor: "rgba(36,74,112,0.07)" }} />

            <Box>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", sm: "center" }}
                gap={0.8}
              >
                <Box>
                  <Stack direction="row" alignItems="center" spacing={0.7}>
                    <RouterRounded
                      sx={{ color: "var(--color-gold-dark)", fontSize: 20 }}
                    />
                    <Typography
                      sx={{
                        color: "var(--color-navy-deep)",
                        fontSize: "12px",
                        fontWeight: 900,
                      }}
                    >
                      شبكة المدرسة
                    </Typography>
                  </Stack>
                  <Typography
                    sx={{ mt: 0.2, color: "var(--color-muted)", fontSize: "9px" }}
                  >
                    اختيارية؛ يمكن الاعتماد على GPS فقط.
                  </Typography>
                </Box>

                <Button
                  type="button"
                  variant="outlined"
                  onClick={onDetectIp}
                  disabled={saving || detectingIp}
                  startIcon={
                    detectingIp ? (
                      <CircularProgress size={14} />
                    ) : (
                      <WifiFindRounded />
                    )
                  }
                  sx={{ borderRadius: "10px", whiteSpace: "nowrap" }}
                >
                  {detectingIp ? "جارٍ الاكتشاف" : "اكتشاف IP"}
                </Button>
              </Stack>

              <Stack direction="row" flexWrap="wrap" gap={0.65} sx={{ mt: 1 }}>
                {currentNetworkIps.length ? (
                  currentNetworkIps.map((ip) => (
                    <Chip
                      key={ip}
                      label={ip}
                      onDelete={saving ? undefined : () => onRemoveNetworkIp(ip)}
                      size="small"
                      sx={{ fontFamily: "monospace", fontSize: "9px" }}
                    />
                  ))
                ) : (
                  <Typography
                    sx={{ color: "var(--color-muted)", fontSize: "9.5px" }}
                  >
                    لا توجد شبكة مسجلة حاليًا.
                  </Typography>
                )}
              </Stack>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                gap={0.8}
                sx={{ mt: 1 }}
              >
                <TextField
                  label="إضافة IP يدوي"
                  value={newIp}
                  onChange={(event) => onNewIpChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      onAddManualIp();
                    }
                  }}
                  disabled={saving}
                  placeholder="مثال: 203.0.113.10"
                  fullWidth
                  size="small"
                />
                <Button
                  type="button"
                  onClick={onAddManualIp}
                  disabled={saving || !newIp.trim()}
                  variant="outlined"
                  startIcon={<AddRounded />}
                  sx={{ borderRadius: "10px", whiteSpace: "nowrap" }}
                >
                  إضافة
                </Button>
              </Stack>
            </Box>
          </Stack>
        </Paper>
      </Box>

      <Alert
        severity="info"
        icon={<InfoOutlined />}
        sx={{
          mt: 1.15,
          py: 0.35,
          borderRadius: "13px",
          border: "1px solid rgba(36,74,112,0.1)",
          backgroundColor: "rgba(36,74,112,0.035)",
          color: "var(--color-navy-deep)",
          fontSize: "9.5px",
          lineHeight: 1.7,
        }}
      >
        التفعيل يظل منفصلًا: المعلمين من شاشة حضور المعلمين، والإداريين
        والمشرفين من شاشتهم. أما الإعدادات الموجودة هنا فهي مشتركة للجميع.
      </Alert>
    </Box>
  </>
);

export default AttendanceLocationSection;
