import { FlagRounded } from "@mui/icons-material";
import {
  Alert,
  Autocomplete,
  Box,
  Chip,
  CircularProgress,
  TextField,
  Typography,
} from "@mui/material";

const LocalNationalitiesSection = ({
  nationalitiesError,
  nationalitiesLoading,
  nationalityOptions,
  selectedNationalityOptions,
  currentLocalNationalities,
  saving,
  onUpdateLocalNationalities,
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
          "linear-gradient(135deg, rgba(211,164,79,0.05), rgba(255,255,255,0.9))",
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          color: "var(--color-navy)",
          backgroundColor: "rgba(36,74,112,0.06)",
          borderRadius: "12px",
        }}
      >
        <FlagRounded />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: { xs: "15px", md: "17px" },
            fontWeight: 900,
          }}
        >
          الجنسيات المحلية
        </Typography>
      </Box>
    </Box>

    <Box sx={{ p: { xs: 1.35, md: 1.8 } }}>
      {nationalitiesError ? (
        <Alert
          severity="warning"
          sx={{ mb: 1.1, py: 0.25, borderRadius: "12px", fontSize: "10px" }}
        >
          {nationalitiesError}
        </Alert>
      ) : null}

      <Autocomplete
        multiple
        disableCloseOnSelect
        loading={nationalitiesLoading}
        disabled={
          saving ||
          (Boolean(nationalitiesError) && nationalityOptions.length === 0)
        }
        options={nationalityOptions}
        value={selectedNationalityOptions}
        onChange={(_, value) => onUpdateLocalNationalities(value)}
        isOptionEqualToValue={(option, value) => option.code === value.code}
        getOptionLabel={(option) => `${option.label} (${option.code})`}
        noOptionsText="لا توجد جنسيات متاحة"
        loadingText="جاري تحميل الجنسيات..."
        renderTags={(value, getTagProps) =>
          value.map((option, index) => (
            <Chip
              {...getTagProps({ index })}
              key={option.code}
              label={`${option.label} - ${option.code}`}
              size="small"
              sx={{
                height: 27,
                color: "var(--color-navy-deep)",
                backgroundColor: "var(--color-gold-soft)",
                border: "1px solid rgba(211,164,79,0.2)",
                fontSize: "9.5px",
                fontWeight: 800,
              }}
            />
          ))
        }
        renderInput={(params) => (
          <TextField
            {...params}
            label="اختر الجنسيات المحلية"
            placeholder={
              currentLocalNationalities.length ? "" : "مثال: السعودية (SA)"
            }
            error={currentLocalNationalities.length === 0}
            helperText={
              currentLocalNationalities.length === 0
                ? "اختر جنسية محلية واحدة على الأقل"
                : `المحدد: ${currentLocalNationalities.join(", ")}`
            }
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {nationalitiesLoading ? <CircularProgress size={16} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 52,
                borderRadius: "13px",
                backgroundColor: "var(--color-white)",
              },
              "& .MuiInputLabel-root": {
                fontSize: "12px",
                fontWeight: 700,
              },
              "& .MuiFormHelperText-root": {
                textAlign: "right",
                mx: 0.5,
                fontSize: "9.5px",
              },
            }}
          />
        )}
      />
    </Box>
  </>
);

export default LocalNationalitiesSection;
