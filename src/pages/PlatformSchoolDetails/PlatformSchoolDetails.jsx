import {
  AccountCircleRounded,
  AlternateEmailRounded,
  ApartmentRounded,
  ArrowBackRounded,
  AutorenewRounded,
  BadgeRounded,
  BlockRounded,
  CalendarMonthRounded,
  CheckCircleRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  EditRounded,
  EmailRounded,
  GroupsRounded,
  HistoryRounded,
  LinkRounded,
  LocationCityRounded,
  LockResetRounded,
  NotesRounded,
  PauseCircleRounded,
  PersonRounded,
  PhoneRounded,
  PlayCircleRounded,
  RefreshRounded,
  SaveRounded,
  WhatsApp,
  WorkspacePremiumRounded,
} from "@mui/icons-material";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import { toast } from "react-toastify";

import {
  activatePlatformSchool,
  approvePlatformSchool,
  deletePlatformSchool,
  getPlatformSchoolById,
  rejectPlatformSchool,
  renewPlatformSchool,
  setPlatformSchoolOwnerPassword,
  suspendPlatformSchool,
  updatePlatformSchool,
  updatePlatformSchoolNotes,
} from "@/APIs/platform/schools";

import DeleteSchoolRequestDialog from "@/components/platform/DeleteSchoolRequestDialog";
import OwnerPasswordDialog from "@/components/platform/OwnerPasswordDialog";
import ReactivateSchoolDialog from "@/components/platform/ReactivateSchoolDialog";
import RejectSchoolDialog from "@/components/platform/RejectSchoolDialog";
import SchoolEditDialog from "@/components/platform/SchoolEditDialog";
import SubscriptionActionDialog from "@/components/platform/SubscriptionActionDialog";
import SubscriptionStatusChip from "@/components/platform/SubscriptionStatusChip";
import SuspendSchoolDialog from "@/components/platform/SuspendSchoolDialog";

import { authColors } from "@/pages/Auth/authColors";

import {
  getSchoolEmail,
  getSchoolId,
  getSchoolName,
  getSchoolPhone,
  getSchoolStatus,
  unwrapPayload,
} from "@/utils/platform/platformData";

import {
  formatGregorianDate,
  formatGregorianDateTime,
  getSubscriptionHistoryActionLabel,
  getSubscriptionStatusMeta,
  getWhatsAppUrl,
} from "@/utils/platform/subscriptionStatus";

const extractSchool = (payload) => {
  const data = unwrapPayload(payload);

  return (
    data?.school ||
    data?.tenant ||
    data?.record ||
    data ||
    null
  );
};

const SectionCard = ({ title, subtitle, action, children }) => (
  <Box
    sx={{
      mt: 1.8,
      p: { xs: 1.8, md: 2.2 },
      borderRadius: "18px",
      backgroundColor: authColors.white,
      border: `1px solid ${authColors.border}`,
      boxShadow: "0 9px 25px rgba(36,74,112,0.045)",
    }}
  >
    <Stack
      direction={{ xs: "column", sm: "row" }}
      alignItems={{ xs: "flex-start", sm: "center" }}
      justifyContent="space-between"
      spacing={1}
      sx={{ mb: 1.6 }}
    >
      <Box>
        <Typography
          sx={{
            color: authColors.navyDeep,
            fontSize: "15px",
            fontWeight: 800,
          }}
        >
          {title}
        </Typography>

        {subtitle ? (
          <Typography
            sx={{
              mt: 0.25,
              color: authColors.muted,
              fontSize: "10.5px",
            }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      {action || null}
    </Stack>

    {children}
  </Box>
);

const InfoCard = ({
  icon,
  label,
  value,
  copyable = false,
  valueDirection = "rtl",
  customContent = null,
}) => {
  const displayValue =
    value !== null && value !== undefined && value !== "" ? value : "—";

  const handleCopy = async () => {
    if (!copyable || !value || value === "—") {
      return;
    }

    try {
      await navigator.clipboard.writeText(String(value));
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذر نسخ القيمة");
    }
  };

  return (
    <Box
      sx={{
        minHeight: 82,
        p: 1.35,
        display: "grid",
        gridTemplateColumns: "38px minmax(0, 1fr) auto",
        alignItems: "center",
        gap: 1,
        borderRadius: "14px",
        backgroundColor: authColors.cream,
        border: "1px solid rgba(36,74,112,0.075)",
      }}
    >
      <Box
        sx={{
          width: 38,
          height: 38,
          display: "grid",
          placeItems: "center",
          borderRadius: "11px",
          color: authColors.goldDark,
          backgroundColor: authColors.goldSoft,
          "& svg": { fontSize: 19 },
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            color: authColors.muted,
            fontSize: "9.5px",
            fontWeight: 700,
          }}
        >
          {label}
        </Typography>

        {customContent || (
          <Typography
            title={String(displayValue)}
            sx={{
              mt: 0.35,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              direction: valueDirection,
              textAlign: valueDirection === "ltr" ? "left" : "right",
              color: authColors.navyDeep,
              fontSize: "12px",
              fontWeight: 800,
            }}
          >
            {displayValue}
          </Typography>
        )}
      </Box>

      {copyable && value && value !== "—" ? (
        <IconButton
          onClick={handleCopy}
          aria-label={`نسخ ${label}`}
          sx={{
            width: 30,
            height: 30,
            color: authColors.navy,
            backgroundColor: "rgba(36,74,112,0.055)",
            "& svg": { fontSize: 15 },
          }}
        >
          <ContentCopyRounded />
        </IconButton>
      ) : (
        <Box />
      )}
    </Box>
  );
};

const PlatformSchoolDetails = () => {
  const navigate = useNavigate();
  const { schoolId } = useParams();

  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [activeDialog, setActiveDialog] = useState(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [reactivateForceEndDate, setReactivateForceEndDate] = useState(false);

  const [ownerPasswordOpen, setOwnerPasswordOpen] = useState(false);
  const [ownerPasswordLoading, setOwnerPasswordLoading] = useState(false);
  const [ownerPasswordError, setOwnerPasswordError] = useState("");

  const [adminNotes, setAdminNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);

  const loadSchool = useCallback(async () => {
    if (!schoolId) {
      setError("معرّف المدرسة غير موجود");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const response = await getPlatformSchoolById(schoolId);

    if (response?.status === false) {
      setError(response?.message || "تعذر تحميل بيانات المدرسة");
      setLoading(false);
      return;
    }

    const extracted = extractSchool(response?.data);
    setSchool(extracted);
    setAdminNotes(String(extracted?.adminNotes ?? ""));
    setLoading(false);
  }, [schoolId]);

  useEffect(() => {
    loadSchool();
  }, [loadSchool]);

  const status = useMemo(() => getSchoolStatus(school), [school]);

  const openActionDialog = (name) => {
    setDialogError("");
    setReactivateForceEndDate(false);
    setActiveDialog(name);
  };

  const closeActionDialog = () => {
    if (dialogLoading) return;
    setActiveDialog(null);
    setDialogError("");
    setReactivateForceEndDate(false);
  };

  const runAction = async (
    apiCall,
    successMessage,
    { redirectToList = false, onConflict } = {}
  ) => {
    setDialogLoading(true);
    setDialogError("");

    const response = await apiCall();
    setDialogLoading(false);

    if (response?.status === false) {
      const message = response?.message || "تعذر تنفيذ الإجراء";
      setDialogError(message);
      if (response?.statusCode === 409 && onConflict) {
        onConflict(response);
      }
      toast.error(message);
      return;
    }

    toast.success(successMessage);
    setActiveDialog(null);
    setDialogError("");
    setReactivateForceEndDate(false);

    if (redirectToList) {
      navigate("/platform/schools", { replace: true });
      return;
    }

    await loadSchool();
  };

  const handleEditSave = async (payload) => {
    setEditLoading(true);

    const response = await updatePlatformSchool(schoolId, payload);

    if (response?.status === false) {
      toast.error(response?.message || "تعذر تعديل بيانات المدرسة");
      setEditLoading(false);
      return;
    }

    toast.success("تم تعديل بيانات المدرسة بنجاح");
    setEditDialogOpen(false);
    setEditLoading(false);

    await loadSchool();
  };

  const handleSaveNotes = async () => {
    setNotesSaving(true);
    const response = await updatePlatformSchoolNotes(schoolId, adminNotes);
    setNotesSaving(false);

    if (response?.status === false) {
      toast.error(response?.message || "تعذر حفظ الملاحظات الداخلية");
      return;
    }

    toast.success("تم حفظ الملاحظات الداخلية بنجاح");
    const updated = extractSchool(response?.data);
    if (updated && typeof updated.adminNotes === "string") {
      setAdminNotes(updated.adminNotes);
      setSchool((prev) => ({ ...(prev || {}), ...updated }));
    }
  };

  const handleSetOwnerPassword = async (newPassword) => {
    setOwnerPasswordLoading(true);
    setOwnerPasswordError("");

    const response = await setPlatformSchoolOwnerPassword(
      schoolId,
      newPassword
    );
    setOwnerPasswordLoading(false);

    if (response?.status === false) {
      const message = response?.message || "تعذر تعيين كلمة مرور المالك";
      setOwnerPasswordError(message);
      toast.error(message);
      return false;
    }

    toast.success("تم تعيين كلمة مرور المالك بنجاح");
    setOwnerPasswordOpen(false);
    setOwnerPasswordError("");
    return true;
  };

  if (loading) {
    return (
      <Box>
        <Skeleton height={112} sx={{ borderRadius: "18px" }} />
        <Skeleton height={220} sx={{ mt: 1.5, borderRadius: "18px" }} />
        <Skeleton height={220} sx={{ mt: 1.5, borderRadius: "18px" }} />
      </Box>
    );
  }

  if (error || !school) {
    return (
      <Box
        sx={{
          minHeight: 340,
          display: "grid",
          placeItems: "center",
          p: 3,
          textAlign: "center",
          borderRadius: "18px",
          backgroundColor: authColors.white,
          border: `1px solid ${authColors.border}`,
        }}
      >
        <Box>
          <Typography
            sx={{ color: authColors.navyDeep, fontSize: "19px", fontWeight: 800 }}
          >
            تعذر فتح المدرسة
          </Typography>

          <Typography
            sx={{ mt: 1, color: authColors.muted, fontSize: "12px" }}
          >
            {error || "بيانات المدرسة غير موجودة"}
          </Typography>

          <Stack direction="row" justifyContent="center" spacing={1} sx={{ mt: 2 }}>
            <Button
              onClick={() => navigate("/platform/schools")}
              startIcon={<ArrowBackRounded />}
            >
              العودة
            </Button>

            <Button onClick={loadSchool} startIcon={<RefreshRounded />}>
              إعادة المحاولة
            </Button>
          </Stack>
        </Box>
      </Box>
    );
  }

  const rawPhone = getSchoolPhone(school);
  const hasPhone = Boolean(rawPhone && rawPhone !== "—");
  const whatsAppUrl = hasPhone ? getWhatsAppUrl(rawPhone) : "";
  const owner = school?.owner || {};
  const history = Array.isArray(school?.subscriptionHistory)
    ? school.subscriptionHistory
    : [];

  const daysLeftDisplay =
    school?.daysLeft !== null && school?.daysLeft !== undefined
      ? `${school.daysLeft} يوم`
      : "—";

  const basicDetails = [
    {
      label: "البريد الإلكتروني",
      value: getSchoolEmail(school),
      icon: <EmailRounded />,
      copyable: true,
      valueDirection: "ltr",
    },
    {
      label: "رابط المدرسة",
      value: school?.slug || "—",
      icon: <LinkRounded />,
      copyable: true,
      valueDirection: "ltr",
    },
    {
      label: "تاريخ التسجيل",
      value: formatGregorianDate(school?.createdAt),
      icon: <CalendarMonthRounded />,
    },
    {
      label: "معرّف المدرسة",
      value: getSchoolId(school) || "—",
      icon: <BadgeRounded />,
      copyable: true,
      valueDirection: "ltr",
    },
  ];

  return (
    <Box>
      {/* Top School Header */}
      <Box
        sx={{
          px: { xs: 1.8, md: 2.2 },
          py: { xs: 1.65, md: 1.8 },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "stretch", md: "center" },
          justifyContent: "space-between",
          gap: 1.5,
          borderRadius: "18px",
          backgroundColor: authColors.white,
          border: `1px solid ${authColors.border}`,
          boxShadow: "0 9px 25px rgba(36,74,112,0.05)",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 52,
              height: 52,
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              borderRadius: "15px",
              color: authColors.goldDark,
              backgroundColor: authColors.goldSoft,
              "& svg": { fontSize: 25 },
            }}
          >
            <ApartmentRounded />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.1}
              sx={{ flexWrap: "wrap", rowGap: 0.6 }}
            >
              <Typography
                sx={{
                  color: authColors.navyDeep,
                  fontSize: { xs: "18px", md: "21px" },
                  fontWeight: 800,
                  lineHeight: 1.25,
                }}
              >
                {getSchoolName(school)}
              </Typography>

              <SubscriptionStatusChip
                status={status}
                daysLeft={school?.daysLeft}
                size="medium"
              />
            </Stack>

            <Typography
              sx={{
                mt: 0.35,
                direction: "ltr",
                textAlign: "right",
                color: authColors.muted,
                fontSize: "10.5px",
              }}
            >
              {school?.slug || "تفاصيل المدرسة"}
            </Typography>
          </Box>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={0.8}>
          <Button
            type="button"
            onClick={() => navigate("/platform/schools")}
            startIcon={<ArrowBackRounded />}
            sx={{
              minHeight: 40,
              px: 1.45,
              borderRadius: "10px",
              color: authColors.navy,
              backgroundColor: "rgba(36,74,112,0.06)",
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.55, mr: 0 },
            }}
          >
            العودة للمدارس
          </Button>

          <Button
            type="button"
            onClick={() => setEditDialogOpen(true)}
            startIcon={<EditRounded />}
            sx={{
              minHeight: 40,
              px: 1.45,
              borderRadius: "10px",
              color: authColors.navy,
              backgroundColor: "rgba(36,74,112,0.085)",
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.55, mr: 0 },
            }}
          >
            تعديل البيانات
          </Button>
        </Stack>
      </Box>

      {/* Card 1: الاشتراك */}
      <SectionCard
        title="الاشتراك"
        subtitle="حالة الاشتراك وتواريخه وإجراءات التحكم"
        action={
          <Stack
            direction="row"
            spacing={0.8}
            sx={{ flexWrap: "wrap", rowGap: 0.8 }}
          >
            {(status === "pending" || status === "rejected") && (
              <Button
                type="button"
                onClick={() => openActionDialog("approve")}
                startIcon={<CheckCircleRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: authColors.white,
                  backgroundColor: "#29734A",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: "#1F5E3C" },
                }}
              >
                قبول وتفعيل
              </Button>
            )}

            {status === "pending" && (
              <Button
                type="button"
                onClick={() => openActionDialog("reject")}
                startIcon={<BlockRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: "#374151",
                  backgroundColor: "rgba(55,65,81,0.12)",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: "rgba(55,65,81,0.2)" },
                }}
              >
                رفض
              </Button>
            )}

            {(status === "trialing" || status === "active") && (
              <Button
                type="button"
                onClick={() => openActionDialog("renew")}
                startIcon={<AutorenewRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: authColors.white,
                  backgroundColor: authColors.navy,
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: authColors.navyDark },
                }}
              >
                تجديد / تمديد
              </Button>
            )}

            {(status === "trialing" || status === "active") && (
              <Button
                type="button"
                onClick={() => openActionDialog("suspend")}
                startIcon={<PauseCircleRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: authColors.danger,
                  backgroundColor: "rgba(201,79,79,0.1)",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: "rgba(201,79,79,0.18)" },
                }}
              >
                إيقاف
              </Button>
            )}

            {(status === "expired" || status === "suspended") && (
              <Button
                type="button"
                onClick={() => openActionDialog("renew")}
                startIcon={<AutorenewRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: authColors.white,
                  backgroundColor: authColors.navy,
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: authColors.navyDark },
                }}
              >
                تجديد
              </Button>
            )}

            {(status === "expired" || status === "suspended") && (
              <Button
                type="button"
                onClick={() => openActionDialog("reactivate")}
                startIcon={<PlayCircleRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: "#29734A",
                  backgroundColor: "rgba(116,201,154,0.18)",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: "rgba(116,201,154,0.28)" },
                }}
              >
                إعادة تفعيل
              </Button>
            )}

            {(status === "pending" || status === "rejected") && (
              <Button
                type="button"
                onClick={() => openActionDialog("delete")}
                startIcon={<DeleteOutlineRounded />}
                sx={{
                  minHeight: 38,
                  px: 1.6,
                  borderRadius: "10px",
                  color: authColors.danger,
                  backgroundColor: "rgba(201,79,79,0.1)",
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
                  "&:hover": { backgroundColor: "rgba(201,79,79,0.18)" },
                }}
              >
                حذف الطلب
              </Button>
            )}
          </Stack>
        }
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(5, minmax(0, 1fr))",
            },
            gap: 1.1,
          }}
        >
          <InfoCard
            icon={<CheckCircleRounded />}
            label="الحالة"
            customContent={
              <Box sx={{ mt: 0.5 }}>
                <SubscriptionStatusChip status={status} daysLeft={school?.daysLeft} />
              </Box>
            }
          />

          <InfoCard
            icon={<WorkspacePremiumRounded />}
            label="الباقة"
            value={school?.subscriptionPlan || "—"}
          />

          <InfoCard
            icon={<CalendarMonthRounded />}
            label="تاريخ البداية"
            value={formatGregorianDate(school?.subscriptionStartedAt)}
          />

          <InfoCard
            icon={<CalendarMonthRounded />}
            label="تاريخ الانتهاء"
            value={
              school?.subscriptionEndsAt
                ? formatGregorianDate(school.subscriptionEndsAt)
                : "بدون تاريخ"
            }
          />

          <InfoCard
            icon={<HistoryRounded />}
            label="الأيام المتبقية"
            value={daysLeftDisplay}
          />
        </Box>

        {school?.statusReason ? (
          <Alert
            severity={status === "suspended" ? "error" : "info"}
            sx={{
              mt: 1.5,
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            آخر سبب مسجّل: {school.statusReason}
          </Alert>
        ) : null}
      </SectionCard>

      {/* Card 2: بيانات الطلب */}
      <SectionCard
        title="بيانات الطلب"
        subtitle="معلومات التواصل والطلب المُقدَّم عند التسجيل"
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(3, minmax(0, 1fr))",
            },
            gap: 1.1,
          }}
        >
          <InfoCard
            icon={<PersonRounded />}
            label="مقدّم الطلب"
            value={school?.contactName || owner?.fullName || "—"}
          />

          <InfoCard
            icon={<PhoneRounded />}
            label="الهاتف"
            value={rawPhone}
            copyable={hasPhone}
            customContent={
              hasPhone ? (
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.35 }}>
                  <Box
                    component="a"
                    href={`tel:${rawPhone}`}
                    sx={{
                      color: authColors.navyDeep,
                      textDecoration: "none",
                      direction: "ltr",
                      fontSize: "12px",
                      fontWeight: 800,
                      "&:hover": { textDecoration: "underline" },
                    }}
                  >
                    {rawPhone}
                  </Box>

                  {whatsAppUrl ? (
                    <Tooltip title="تواصل عبر واتساب">
                      <IconButton
                        component="a"
                        href={whatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="small"
                        aria-label="واتساب"
                        sx={{
                          color: "#16A34A",
                          backgroundColor: "rgba(22,163,74,0.12)",
                          "&:hover": { backgroundColor: "rgba(22,163,74,0.22)" },
                        }}
                      >
                        <WhatsApp sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  ) : null}
                </Stack>
              ) : null
            }
          />

          <InfoCard
            icon={<EmailRounded />}
            label="البريد الإلكتروني"
            value={getSchoolEmail(school)}
            copyable
            valueDirection="ltr"
          />

          <InfoCard
            icon={<LocationCityRounded />}
            label="المدينة"
            value={school?.city || "—"}
          />

          <InfoCard
            icon={<GroupsRounded />}
            label="العدد التقريبي للطلاب"
            value={
              school?.expectedStudents !== null &&
              school?.expectedStudents !== undefined
                ? String(school.expectedStudents)
                : "—"
            }
          />
        </Box>

        <Box
          sx={{
            mt: 1.2,
            p: 1.5,
            borderRadius: "14px",
            backgroundColor: authColors.cream,
            border: "1px solid rgba(36,74,112,0.075)",
          }}
        >
          <Typography
            sx={{ color: authColors.muted, fontSize: "10px", fontWeight: 700 }}
          >
            رسالة أو ملاحظات مقدّم الطلب
          </Typography>

          <Typography
            sx={{
              mt: 0.5,
              color: school?.requestMessage ? authColors.navyDeep : authColors.muted,
              fontSize: "12.5px",
              lineHeight: 1.8,
              whiteSpace: "pre-wrap",
            }}
          >
            {school?.requestMessage || "لا توجد ملاحظات مرفقة مع الطلب."}
          </Typography>
        </Box>
      </SectionCard>

      {/* Card 3: حساب المالك */}
      <SectionCard
        title="حساب المالك"
        subtitle="بيانات حساب مالك المدرسة (OWNER)"
        action={
          <Button
            type="button"
            onClick={() => {
              setOwnerPasswordError("");
              setOwnerPasswordOpen(true);
            }}
            startIcon={<LockResetRounded />}
            sx={{
              minHeight: 38,
              px: 1.7,
              borderRadius: "10px",
              color: authColors.white,
              backgroundColor: authColors.navy,
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
              "&:hover": { backgroundColor: authColors.navyDark },
            }}
          >
            تعيين كلمة مرور المالك
          </Button>
        }
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(3, minmax(0, 1fr))",
            },
            gap: 1.1,
          }}
        >
          <InfoCard
            icon={<AccountCircleRounded />}
            label="اسم المستخدم"
            value={owner?.username || "—"}
            copyable={Boolean(owner?.username)}
            valueDirection="ltr"
          />

          <InfoCard
            icon={<AlternateEmailRounded />}
            label="البريد الإلكتروني"
            value={owner?.email || "—"}
            copyable={Boolean(owner?.email)}
            valueDirection="ltr"
          />

          <InfoCard
            icon={<PersonRounded />}
            label="الاسم الكامل"
            value={owner?.fullName || owner?.name || "—"}
          />
        </Box>
      </SectionCard>

      {/* Card 4: بيانات المدرسة الأساسية */}
      <SectionCard
        title="بيانات المدرسة"
        subtitle="المعلومات الأساسية ومعرّفات النظام"
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1.1,
          }}
        >
          {basicDetails.map((item) => (
            <InfoCard key={item.label} {...item} />
          ))}
        </Box>
      </SectionCard>

      {/* Card 5: ملاحظات داخلية */}
      <SectionCard
        title="ملاحظات داخلية"
        subtitle="لا تظهر هذه الملاحظات للمدرسة"
        action={
          <Button
            type="button"
            disabled={notesSaving}
            onClick={handleSaveNotes}
            startIcon={
              notesSaving ? (
                <CircularProgress size={15} sx={{ color: "inherit" }} />
              ) : (
                <SaveRounded />
              )
            }
            sx={{
              minHeight: 38,
              px: 1.9,
              borderRadius: "10px",
              color: authColors.white,
              backgroundColor: authColors.navy,
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.6, mr: 0 },
              "&:hover": { backgroundColor: authColors.navyDark },
            }}
          >
            حفظ
          </Button>
        }
      >
        <TextField
          fullWidth
          multiline
          rows={4}
          value={adminNotes}
          onChange={(event) => setAdminNotes(event.target.value)}
          disabled={notesSaving}
          placeholder="اكتب ملاحظات فريق المنصة الداخلية حول المدرسة أو التواصل..."
          inputProps={{ maxLength: 4000 }}
          InputProps={{
            startAdornment: (
              <NotesRounded
                sx={{
                  color: authColors.muted,
                  ml: 1,
                  mt: 0.5,
                  alignSelf: "flex-start",
                  fontSize: 19,
                }}
              />
            ),
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: "14px",
              backgroundColor: authColors.cream,
              fontSize: "13px",
              lineHeight: 1.8,
            },
          }}
        />
      </SectionCard>

      {/* Card 6: سجل الاشتراك */}
      <SectionCard
        title="سجل الاشتراك"
        subtitle="التسلسل الزمني لجميع التغييرات على اشتراك المدرسة"
      >
        {history.length ? (
          <Stack spacing={1.2}>
            {history.map((entry, idx) => {
              const statusMeta = entry?.status
                ? getSubscriptionStatusMeta(entry.status)
                : null;
              const actorName = entry?.byName || "النظام";

              return (
                <Box
                  key={`${entry?.action || "event"}-${entry?.at || idx}-${idx}`}
                  sx={{
                    p: 1.5,
                    borderRadius: "14px",
                    backgroundColor: authColors.cream,
                    border: "1px solid rgba(36,74,112,0.08)",
                    borderRight: `4px solid ${statusMeta?.color || authColors.gold}`,
                  }}
                >
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    justifyContent="space-between"
                    spacing={0.8}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography
                        sx={{
                          color: authColors.navyDeep,
                          fontSize: "13px",
                          fontWeight: 800,
                        }}
                      >
                        {getSubscriptionHistoryActionLabel(entry?.action)}
                      </Typography>

                      <Typography
                        sx={{
                          color: authColors.muted,
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        بواسطة: {actorName}
                      </Typography>
                    </Stack>

                    <Typography
                      sx={{
                        color: authColors.muted,
                        fontSize: "11px",
                        direction: "ltr",
                      }}
                    >
                      {formatGregorianDateTime(entry?.at)}
                    </Typography>
                  </Stack>

                  {(entry?.plan ||
                    entry?.endsAt ||
                    (entry?.amount !== null && entry?.amount !== undefined)) && (
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ mt: 0.9, flexWrap: "wrap", rowGap: 0.5 }}
                    >
                      {entry?.plan ? (
                        <Typography sx={{ fontSize: "11.5px", color: authColors.text }}>
                          <strong>الباقة:</strong> {entry.plan}
                        </Typography>
                      ) : null}

                      {entry?.endsAt ? (
                        <Typography sx={{ fontSize: "11.5px", color: authColors.text }}>
                          <strong>ينتهي في:</strong>{" "}
                          {formatGregorianDate(entry.endsAt)}
                        </Typography>
                      ) : null}

                      {entry?.amount !== null && entry?.amount !== undefined ? (
                        <Typography sx={{ fontSize: "11.5px", color: authColors.text }}>
                          <strong>المبلغ:</strong> {entry.amount}{" "}
                          {entry.currency === "SAR" || !entry.currency
                            ? "ريال"
                            : entry.currency}
                        </Typography>
                      ) : null}
                    </Stack>
                  )}

                  {entry?.note ? (
                    <Typography
                      sx={{
                        mt: 0.8,
                        color: authColors.text,
                        fontSize: "12px",
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {entry.note}
                    </Typography>
                  ) : null}
                </Box>
              );
            })}
          </Stack>
        ) : (
          <Typography
            sx={{ py: 2, textAlign: "center", color: authColors.muted, fontSize: "12px" }}
          >
            لا توجد سجلات اشتراك حتى الآن.
          </Typography>
        )}
      </SectionCard>

      {/* Dialogs */}
      <SchoolEditDialog
        open={editDialogOpen}
        schoolName={getSchoolName(school)}
        schoolPhone={getSchoolPhone(school)}
        loading={editLoading}
        onClose={() => setEditDialogOpen(false)}
        onSave={handleEditSave}
      />

      <SubscriptionActionDialog
        open={activeDialog === "approve" || activeDialog === "renew"}
        mode={activeDialog === "renew" ? "renew" : "approve"}
        schoolName={getSchoolName(school)}
        currentPlan={school?.subscriptionPlan || "pro"}
        currentEndsAt={school?.subscriptionEndsAt || null}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onSubmit={(payload) => {
          if (activeDialog === "renew") {
            runAction(
              () => renewPlatformSchool(schoolId, payload),
              "تم تجديد الاشتراك بنجاح"
            );
          } else {
            runAction(
              () => approvePlatformSchool(schoolId, payload),
              "تم قبول وتفعيل المدرسة بنجاح"
            );
          }
        }}
      />

      <RejectSchoolDialog
        open={activeDialog === "reject"}
        schoolName={getSchoolName(school)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={(payload) =>
          runAction(
            () => rejectPlatformSchool(schoolId, payload),
            "تم رفض الطلب بنجاح"
          )
        }
      />

      <SuspendSchoolDialog
        open={activeDialog === "suspend"}
        schoolName={getSchoolName(school)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={(payload) =>
          runAction(
            () => suspendPlatformSchool(schoolId, payload),
            "تم إيقاف المدرسة بنجاح"
          )
        }
      />

      <ReactivateSchoolDialog
        open={activeDialog === "reactivate"}
        schoolName={getSchoolName(school)}
        currentEndsAt={school?.subscriptionEndsAt || null}
        loading={dialogLoading}
        errorMessage={dialogError}
        forceAskEndDate={reactivateForceEndDate}
        onClose={closeActionDialog}
        onConfirm={(payload) =>
          runAction(
            () => activatePlatformSchool(schoolId, payload),
            "تمت إعادة تفعيل المدرسة بنجاح",
            {
              onConflict: () => setReactivateForceEndDate(true),
            }
          )
        }
      />

      <DeleteSchoolRequestDialog
        open={activeDialog === "delete"}
        schoolName={getSchoolName(school)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={() =>
          runAction(
            () => deletePlatformSchool(schoolId),
            "تم حذف الطلب بنجاح",
            { redirectToList: true }
          )
        }
      />

      <OwnerPasswordDialog
        open={ownerPasswordOpen}
        ownerName={owner?.fullName || owner?.username || getSchoolName(school)}
        loading={ownerPasswordLoading}
        errorMessage={ownerPasswordError}
        onClose={() => {
          if (!ownerPasswordLoading) {
            setOwnerPasswordOpen(false);
            setOwnerPasswordError("");
          }
        }}
        onSubmit={handleSetOwnerPassword}
      />
    </Box>
  );
};

export default PlatformSchoolDetails;
