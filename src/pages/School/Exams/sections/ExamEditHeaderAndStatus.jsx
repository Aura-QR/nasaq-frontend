import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  AddCircleOutlineRounded,
  GradeRounded,
  InfoOutlined,
} from "@mui/icons-material";

export const SectionHeading = ({ icon, title, description }) => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={1}
    sx={{
      pb: 1.25,
      mb: 1.5,
      borderBottom: "1px solid rgba(36,74,112,0.07)",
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
        border: "1px solid rgba(211,164,79,0.22)",
        borderRadius: "12px",

        "& svg": {
          fontSize: 21,
        },
      }}
    >
      {icon}
    </Box>

    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{
          color: "var(--color-navy-deep)",
          fontSize: "16px",
          fontWeight: 800,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          mt: 0.2,
          color: "var(--color-muted)",
          fontSize: "10px",
          lineHeight: 1.6,
        }}
      >
        {description}
      </Typography>
    </Box>
  </Stack>
);

export const GradesCriteriaStatus = ({
  loading,
  hasGradesCriteria,
  subjectId,
  academicYearId,
  termId,
  canAddCriteria,
  navigate,
}) => {
  if (!subjectId || !academicYearId) {
    return (
      <Paper
        elevation={0}
        sx={{
          mt: 1.25,
          minHeight: 150,
          p: 2,
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          backgroundColor: "var(--color-cream)",
        }}
      >
        <Stack alignItems="center" spacing={0.7}>
          <InfoOutlined
            sx={{
              color: "var(--color-gold-dark)",
            }}
          />

          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: "13px",
              fontWeight: 800,
            }}
          >
            اختر المادة والسنة الدراسية
          </Typography>

          <Typography
            sx={{
              color: "var(--color-muted)",
              fontSize: "10px",
            }}
          >
            بعد الاختيار سنتحقق من وجود توزيع درجات للمادة.
          </Typography>
        </Stack>
      </Paper>
    );
  }

  if (loading) {
    return (
      <Paper
        elevation={0}
        sx={{
          mt: 1.25,
          minHeight: 150,
          display: "grid",
          placeItems: "center",
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          backgroundColor: "var(--color-cream)",
        }}
      >
        <Stack alignItems="center" spacing={1}>
          <CircularProgress
            size={25}
            sx={{
              color: "var(--color-gold-dark)",
            }}
          />

          <Typography
            sx={{
              color: "var(--color-muted)",
              fontSize: "10px",
            }}
          >
            جاري التحقق من توزيع الدرجات...
          </Typography>
        </Stack>
      </Paper>
    );
  }

  if (hasGradesCriteria) {
    return null;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        mt: 1.25,
        minHeight: 190,
        p: 2,
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        border: "1px solid rgba(211,164,79,0.20)",
        borderRadius: "18px",
        background:
          "linear-gradient(135deg, rgba(255,252,247,0.98), rgba(251,240,216,0.50))",
      }}
    >
      <Stack alignItems="center" spacing={0.9}>
        <Box
          sx={{
            width: 52,
            height: 52,
            display: "grid",
            placeItems: "center",
            color: "var(--color-gold-dark)",
            backgroundColor: "var(--color-gold-soft)",
            borderRadius: "15px",
          }}
        >
          <GradeRounded />
        </Box>

        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: "14px",
            fontWeight: 800,
          }}
        >
          لا يوجد توزيع درجات مطابق لهذه المادة
        </Typography>

        <Typography
          sx={{
            maxWidth: 430,
            color: "var(--color-muted)",
            fontSize: "10px",
            lineHeight: 1.7,
          }}
        >
          يجب إضافة توزيع درجات للمادة في السنة المحددة قبل إنشاء الاختبار.
        </Typography>

        {canAddCriteria ? (
          <Button
            type="button"
            onClick={() => {
              const params = new URLSearchParams();
              params.set("subjectId", subjectId);
              params.set("academicYearId", academicYearId);

              if (termId) {
                params.set("termId", termId);
              }

              navigate(`/school/gradesCriteria/add?${params.toString()}`);
            }}
            variant="contained"
            startIcon={<AddCircleOutlineRounded />}
            sx={{
              mt: 0.4,
              minHeight: 42,
              px: 2,
              borderRadius: "12px",
              color: "var(--color-white)",
              background:
                "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",

              "& .MuiButton-startIcon": {
                marginLeft: "7px",
                marginRight: 0,
              },
            }}
          >
            إضافة توزيع درجات
          </Button>
        ) : (
          <Typography
            sx={{
              color: "var(--color-danger)",
              fontSize: "10px",
              fontWeight: 700,
            }}
          >
            لا تملك صلاحية إضافة توزيع درجات؛ تواصل مع المسؤول.
          </Typography>
        )}
      </Stack>
    </Paper>
  );
};
