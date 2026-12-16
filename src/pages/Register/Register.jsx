import {
  AccountCircleOutlined,
  AlternateEmailOutlined,
  ArrowBackRounded,
  BadgeOutlined,
  BusinessOutlined,
  CheckCircleRounded,
  EmailOutlined,
  GroupsOutlined,
  HomeRounded,
  LinkRounded,
  LocationCityOutlined,
  LockOutlined,
  NotesOutlined,
  PhoneOutlined,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";

import {
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import registerRequest from "@/APIs/auth/register";

import AuthLayout, { AuthField } from "../Auth/AuthLayout";
import { authColors } from "../Auth/authColors";

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SLUG_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const USERNAME_PATTERN =
  /^[a-zA-Z0-9._-]{4,20}$/;

const PHONE_PATTERN =
  /^\+?[1-9]\d{7,14}$/;

const getResponseError = (response) => {
  if (typeof response === "string") {
    return response;
  }

  return (
    response?.message ||
    response?.error ||
    response?.data?.message ||
    "تعذر تسجيل المدرسة"
  );
};

const isSuccessfulResponse = (response) => {
  if (!response) {
    return false;
  }

  if (typeof response === "string") {
    return false;
  }

  return response?.status !== false;
};

const Register = () => {
  const navigate = useNavigate();

  const [loading, setLoading] =
    useState(false);

  const [
    submittedSchoolName,
    setSubmittedSchoolName,
  ] = useState("");

  const [
    showOwnerPassword,
    setShowOwnerPassword,
  ] = useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const {
    register,
    handleSubmit,
    watch,

    formState: { errors },
  } = useForm({
    defaultValues: {
      schoolName: "",
      slug: "",
      schoolEmail: "",
      phone: "",
      city: "",
      expectedStudents: "",
      message: "",

      ownerName: "",
      ownerUsername: "",
      ownerEmail: "",
      ownerPassword: "",
      confirmOwnerPassword: "",
    },
  });

  const ownerPassword = watch(
    "ownerPassword"
  );

  const onSubmit = async (data) => {
    try {
      setLoading(true);

      const payload = {
        schoolName:
          data.schoolName.trim(),

        slug:
          data.slug.trim(),

        schoolEmail:
          data.schoolEmail.trim(),

        phone:
          data.phone.trim(),

        city:
          data.city.trim(),

        expectedStudents:
          data.expectedStudents,

        message:
          data.message.trim(),

        ownerName:
          data.ownerName.trim(),

        ownerUsername:
          data.ownerUsername.trim(),

        ownerEmail:
          data.ownerEmail.trim(),

        ownerPassword:
          data.ownerPassword,
      };

      const response =
        await registerRequest(payload);

      if (
        !isSuccessfulResponse(response)
      ) {
        toast.error(
          getResponseError(response)
        );

        return;
      }

      setSubmittedSchoolName(
        response?.school?.name ||
          payload.schoolName
      );
    } catch (error) {
      console.error(
        "School registration error:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "حدث خطأ أثناء إرسال طلب الاشتراك"
      );
    } finally {
      setLoading(false);
    }
  };

  if (submittedSchoolName) {
    return (
      <AuthLayout
        activeMode="register"
        title="أنشئ مدرستك في نَسّق"
        description="سجّل بيانات المدرسة وحساب المالك لبدء إدارة المنصة من مكان واحد."
      >
        <Box
          sx={{
            p: { xs: 2.5, sm: 3.5 },
            textAlign: "center",
            borderRadius: "20px",
            backgroundColor: authColors.cream,
            border: `1px solid ${authColors.border}`,
            boxShadow: "0 14px 36px rgba(36,74,112,0.08)",
          }}
        >
          <Box
            sx={{
              width: 72,
              height: 72,
              mx: "auto",
              mb: 2,
              display: "grid",
              placeItems: "center",
              borderRadius: "20px",
              color: "#29734A",
              backgroundColor: "rgba(116,201,154,0.18)",
              border: "1px solid rgba(41,115,74,0.25)",
              "& svg": {
                fontSize: 38,
              },
            }}
          >
            <CheckCircleRounded />
          </Box>

          <Typography
            sx={{
              color: authColors.navyDeep,
              fontSize: { xs: "19px", sm: "22px" },
              fontWeight: 800,
            }}
          >
            تم استلام طلب اشتراككم
          </Typography>

          <Box
            sx={{
              mt: 1.5,
              px: 2,
              py: 0.9,
              display: "inline-flex",
              alignItems: "center",
              gap: 0.8,
              borderRadius: "999px",
              color: authColors.navy,
              backgroundColor: authColors.goldSoft,
              border: `1px solid rgba(211,164,79,0.45)`,
              fontSize: "13px",
              fontWeight: 800,
            }}
          >
            <BusinessOutlined sx={{ fontSize: 18, color: authColors.goldDark }} />
            <span>{submittedSchoolName}</span>
          </Box>

          <Typography
            sx={{
              mt: 2,
              color: authColors.text,
              fontSize: "14px",
              lineHeight: 1.9,
            }}
          >
            شكرًا لاهتمامكم بمنصة نسق. سيتواصل معكم فريقنا خلال يوم عمل لإتمام الاشتراك وتفعيل حساب المدرسة.
          </Typography>

          <Button
            fullWidth
            type="button"
            onClick={() => navigate("/")}
            startIcon={<HomeRounded />}
            sx={{
              minHeight: 54,
              mt: 3,
              px: 2.5,
              borderRadius: "15px",
              color: authColors.goldSoft,
              background: `linear-gradient(135deg, ${authColors.navyLight} 0%, ${authColors.navyDark} 100%)`,
              boxShadow: "0 15px 32px rgba(7,22,41,0.22)",
              fontSize: "14px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": {
                ml: 0.9,
                mr: 0,
              },
              "&:hover": {
                background: `linear-gradient(135deg, ${authColors.navy} 0%, ${authColors.navyDark} 100%)`,
              },
            }}
          >
            العودة إلى الصفحة الرئيسية
          </Button>
        </Box>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      activeMode="register"
      title="أنشئ مدرستك في نَسّق"
      description="سجّل بيانات المدرسة وحساب المالك لبدء إدارة المنصة من مكان واحد."
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(
          onSubmit
        )}
      >
        <Stack spacing={2.2}>
          <FormSectionTitle
            title="بيانات المدرسة"
            description="هذه البيانات تُستخدم لإنشاء المدرسة وربط جميع المستخدمين بها."
          />

          <Box
            sx={{
              display: "grid",

              gridTemplateColumns: {
                xs: "1fr",
                sm: "1fr 1fr",
              },

              gap: 1.8,
            }}
          >
            <AuthField
              label="اسم المدرسة"
              type="text"
              placeholder="مثال: مدرسة نَسّق الأهلية"
              autoComplete="organization"
              icon={<BusinessOutlined />}
              error={
                errors.schoolName?.message
              }
              registration={register(
                "schoolName",
                {
                  required:
                    "اسم المدرسة مطلوب",

                  minLength: {
                    value: 3,

                    message:
                      "اسم المدرسة يجب ألا يقل عن 3 أحرف",
                  },
                }
              )}
            />

            <AuthField
              label="معرّف المدرسة"
              type="text"
              placeholder="مثال: nasaq-school"
              autoComplete="off"
              inputMode="text"
              icon={<LinkRounded />}
              error={
                errors.slug?.message
              }
              registration={register(
                "slug",
                {
                  required:
                    "معرّف المدرسة مطلوب",

                  pattern: {
                    value:
                      SLUG_PATTERN,

                    message:
                      "استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطة فقط",
                  },
                }
              )}
            />

            <AuthField
              label="البريد الإلكتروني للمدرسة"
              type="email"
              placeholder="info@school.com"
              autoComplete="email"
              icon={<EmailOutlined />}
              error={
                errors.schoolEmail
                  ?.message
              }
              registration={register(
                "schoolEmail",
                {
                  required:
                    "البريد الإلكتروني للمدرسة مطلوب",

                  pattern: {
                    value:
                      EMAIL_PATTERN,

                    message:
                      "أدخل بريدًا إلكترونيًا صحيحًا",
                  },
                }
              )}
            />

            <AuthField
              label="رقم هاتف المدرسة (اختياري)"
              type="tel"
              placeholder="+9665xxxxxxxx"
              autoComplete="tel"
              inputMode="tel"
              icon={<PhoneOutlined />}
              error={
                errors.phone?.message
              }
              registration={register(
                "phone",
                {
                  setValueAs: (
                    value
                  ) =>
                    String(
                      value || ""
                    ).replace(
                      /[\s()-]/g,
                      ""
                    ),

                  validate: (
                    value
                  ) => {
                    if (!value)
                      return true;

                    return (
                      PHONE_PATTERN.test(
                        value
                      ) ||
                      "أدخل رقم هاتف دوليًا صحيحًا"
                    );
                  },
                }
              )}
            />

            <AuthField
              label="المدينة"
              type="text"
              placeholder="مثال: الرياض"
              autoComplete="address-level2"
              maxLength={80}
              icon={<LocationCityOutlined />}
              error={errors.city?.message}
              registration={register("city", {
                maxLength: {
                  value: 80,
                  message: "اسم المدينة يجب ألا يتجاوز 80 حرفًا",
                },
              })}
            />

            <AuthField
              label="العدد التقريبي للطلاب"
              type="number"
              placeholder="مثال: 350"
              inputMode="numeric"
              min={1}
              max={20000}
              icon={<GroupsOutlined />}
              error={errors.expectedStudents?.message}
              registration={register("expectedStudents", {
                validate: (value) => {
                  if (value === "" || value === null || value === undefined) {
                    return true;
                  }
                  const numeric = Number(value);
                  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 20000) {
                    return "أدخل عددًا صحيحًا بين 1 و 20000";
                  }
                  return true;
                },
              })}
            />
          </Box>

          <AuthField
            label="ملاحظات أو استفسارات"
            placeholder="اذكر أي تفاصيل أو استفسارات إضافية (اختياري)"
            multiline
            rows={3}
            maxLength={1000}
            icon={<NotesOutlined />}
            error={errors.message?.message}
            registration={register("message", {
              maxLength: {
                value: 1000,
                message: "يجب ألا تتجاوز الملاحظات 1000 حرف",
              },
            })}
          />

          <Divider
            sx={{
              borderColor:
                "rgba(36,74,112,0.10)",
            }}
          />

          <FormSectionTitle
            title="بيانات مالك المدرسة"
            description="سيتم إنشاء حساب OWNER بهذه البيانات لاستخدام لوحة إدارة المدرسة."
          />

          <Box
            sx={{
              display: "grid",

              gridTemplateColumns: {
                xs: "1fr",
                sm: "1fr 1fr",
              },

              gap: 1.8,
            }}
          >
            <AuthField
              label="اسم المالك"
              type="text"
              placeholder="أدخل الاسم بالكامل"
              autoComplete="name"
              icon={<BadgeOutlined />}
              error={
                errors.ownerName
                  ?.message
              }
              registration={register(
                "ownerName",
                {
                  required:
                    "اسم المالك مطلوب",

                  minLength: {
                    value: 3,

                    message:
                      "اسم المالك يجب ألا يقل عن 3 أحرف",
                  },
                }
              )}
            />

            <AuthField
              label="اسم المستخدم"
              type="text"
              placeholder="مثال: owner_ahmed"
              autoComplete="username"
              icon={
                <AccountCircleOutlined />
              }
              error={
                errors.ownerUsername
                  ?.message
              }
              registration={register(
                "ownerUsername",
                {
                  required:
                    "اسم المستخدم مطلوب",

                  pattern: {
                    value:
                      USERNAME_PATTERN,

                    message:
                      "استخدم من 4 إلى 20 حرفًا إنجليزيًا أو رقمًا",
                  },
                }
              )}
            />

            <AuthField
              label="البريد الإلكتروني للمالك"
              type="email"
              placeholder="owner@school.com"
              autoComplete="email"
              icon={
                <AlternateEmailOutlined />
              }
              error={
                errors.ownerEmail
                  ?.message
              }
              registration={register(
                "ownerEmail",
                {
                  required:
                    "البريد الإلكتروني للمالك مطلوب",

                  pattern: {
                    value:
                      EMAIL_PATTERN,

                    message:
                      "أدخل بريدًا إلكترونيًا صحيحًا",
                  },
                }
              )}
            />

            <Box />

            <AuthField
              label="كلمة مرور المالك"
              type={
                showOwnerPassword
                  ? "text"
                  : "password"
              }
              placeholder="أدخل كلمة المرور"
              autoComplete="new-password"
              icon={<LockOutlined />}
              error={
                errors.ownerPassword
                  ?.message
              }
              registration={register(
                "ownerPassword",
                {
                  required:
                    "كلمة مرور المالك مطلوبة",

                  minLength: {
                    value: 6,

                    message:
                      "كلمة المرور يجب ألا تقل عن 6 أحرف",
                  },
                }
              )}
              endAdornment={
                <IconButton
                  type="button"
                  size="small"
                  onClick={() =>
                    setShowOwnerPassword(
                      (previous) =>
                        !previous
                    )
                  }
                  aria-label="إظهار أو إخفاء كلمة مرور المالك"
                  sx={{
                    color:
                      authColors.navyLight,
                  }}
                >
                  {showOwnerPassword ? (
                    <VisibilityOffOutlined fontSize="small" />
                  ) : (
                    <VisibilityOutlined fontSize="small" />
                  )}
                </IconButton>
              }
            />

            <AuthField
              label="تأكيد كلمة المرور"
              type={
                showConfirmPassword
                  ? "text"
                  : "password"
              }
              placeholder="أعد كتابة كلمة المرور"
              autoComplete="new-password"
              icon={<LockOutlined />}
              error={
                errors
                  .confirmOwnerPassword
                  ?.message
              }
              registration={register(
                "confirmOwnerPassword",
                {
                  required:
                    "تأكيد كلمة المرور مطلوب",

                  validate: (
                    value
                  ) =>
                    value ===
                      ownerPassword ||
                    "كلمتا المرور غير متطابقتين",
                }
              )}
              endAdornment={
                <IconButton
                  type="button"
                  size="small"
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) =>
                        !previous
                    )
                  }
                  aria-label="إظهار أو إخفاء تأكيد كلمة المرور"
                  sx={{
                    color:
                      authColors.navyLight,
                  }}
                >
                  {showConfirmPassword ? (
                    <VisibilityOffOutlined fontSize="small" />
                  ) : (
                    <VisibilityOutlined fontSize="small" />
                  )}
                </IconButton>
              }
            />
          </Box>
        </Stack>

        <Button
          fullWidth
          type="submit"
          disabled={loading}
          sx={{
            minHeight: 58,
            mt: 2.8,
            px: 2,

            borderRadius: "15px",

            color:
              authColors.goldSoft,

            background: `linear-gradient(
              135deg,
              ${authColors.navyLight} 0%,
              ${authColors.navyDark} 100%
            )`,

            boxShadow:
              "0 15px 32px rgba(7,22,41,0.24)",

            textTransform: "none",

            transition:
              "transform 0.2s ease, box-shadow 0.2s ease",

            "&:hover": {
              transform:
                "translateY(-2px)",

              boxShadow:
                "0 19px 38px rgba(7,22,41,0.30)",

              background: `linear-gradient(
                135deg,
                ${authColors.navy} 0%,
                ${authColors.navyDark} 100%
              )`,
            },

            "&:disabled": {
              color:
                "rgba(255,255,255,0.8)",

              background:
                "#8893A1",
            },
          }}
        >
          {loading ? (
            <CircularProgress
              size={23}
              sx={{
                color:
                  authColors.goldSoft,
              }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",

                display: "flex",
                alignItems: "center",
                justifyContent:
                  "space-between",
              }}
            >
              <Typography
                sx={{
                  flex: 1,
                  fontSize: "14px",
                  fontWeight: 800,
                }}
              >
                إنشاء المدرسة
              </Typography>

              <Box
                sx={{
                  width: 38,
                  height: 38,

                  display: "grid",
                  placeItems: "center",

                  borderRadius: "50%",

                  border: `1px solid ${authColors.gold}`,

                  color:
                    authColors.gold,

                  "& svg": {
                    fontSize: 20,
                  },
                }}
              >
                <ArrowBackRounded />
              </Box>
            </Box>
          )}
        </Button>
      </Box>
    </AuthLayout>
  );
};

const FormSectionTitle = ({
  title,
  description,
}) => (
  <Box>
    <Typography
      sx={{
        color:
          authColors.navyDark,

        fontSize: "15px",
        fontWeight: 800,
      }}
    >
      {title}
    </Typography>

    <Typography
      sx={{
        mt: 0.35,

        color:
          authColors.muted,

        fontSize: "11px",
        lineHeight: 1.7,
      }}
    >
      {description}
    </Typography>
  </Box>
);

export default Register;
