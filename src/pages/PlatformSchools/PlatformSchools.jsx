import {
  ApartmentRounded,
  AutorenewRounded,
  BlockRounded,
  CheckCircleRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  FilterAltOffRounded,
  MoreVertRounded,
  OpenInNewRounded,
  PauseCircleRounded,
  PlayCircleRounded,
  RefreshRounded,
  SearchRounded,
  WhatsApp,
} from "@mui/icons-material";

import {
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Pagination,
  Select,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { toast } from "react-toastify";

import {
  activatePlatformSchool,
  approvePlatformSchool,
  deletePlatformSchool,
  getPlatformSchools,
  rejectPlatformSchool,
  renewPlatformSchool,
  suspendPlatformSchool,
} from "@/APIs/platform/schools";

import DeleteSchoolRequestDialog from "@/components/platform/DeleteSchoolRequestDialog";
import ReactivateSchoolDialog from "@/components/platform/ReactivateSchoolDialog";
import RejectSchoolDialog from "@/components/platform/RejectSchoolDialog";
import SubscriptionActionDialog from "@/components/platform/SubscriptionActionDialog";
import SubscriptionStatusChip from "@/components/platform/SubscriptionStatusChip";
import SuspendSchoolDialog from "@/components/platform/SuspendSchoolDialog";

import { authColors } from "@/pages/Auth/authColors";

import {
  extractSchools,
  getSchoolEmail,
  getSchoolId,
  getSchoolName,
  getSchoolPhone,
  getSchoolStatus,
  unwrapPayload,
} from "@/utils/platform/platformData";

import {
  formatGregorianDate,
  getWhatsAppUrl,
} from "@/utils/platform/subscriptionStatus";

const PAGE_LIMIT = 25;

const STATUS_TABS = [
  { key: "", countKey: "all", label: "الكل" },
  { key: "pending", countKey: "pending", label: "طلبات جديدة", highlightPending: true },
  { key: "trialing", countKey: "trialing", label: "تجربة" },
  { key: "active", countKey: "active", label: "مفعّلة" },
  { key: "expiring", countKey: "expiring", label: "تنتهي خلال 30 يومًا" },
  { key: "expired", countKey: "expired", label: "منتهية" },
  { key: "suspended", countKey: "suspended", label: "موقوفة" },
  { key: "rejected", countKey: "rejected", label: "مرفوضة" },
];

const SORT_OPTIONS = [
  { value: "createdAt", label: "الأحدث تسجيلًا" },
  { value: "name", label: "الاسم" },
  { value: "subscriptionEndsAt", label: "الأقرب انتهاءً" },
];

const DEFAULT_COUNTS = {
  all: 0,
  pending: 0,
  trialing: 0,
  active: 0,
  expiring: 0,
  expired: 0,
  suspended: 0,
  rejected: 0,
};

const getContactName = (school) =>
  school?.contactName ||
  school?.owner?.fullName ||
  school?.ownerName ||
  "—";

const copyContactDetails = async (school) => {
  const name = getSchoolName(school);
  const contact = getContactName(school);
  const phone = getSchoolPhone(school);
  const email = getSchoolEmail(school);
  const city = school?.city || "—";

  const text = [
    `المدرسة: ${name}`,
    `مقدّم الطلب: ${contact}`,
    `الهاتف: ${phone}`,
    `البريد: ${email}`,
    `المدينة: ${city}`,
  ].join("\n");

  try {
    await navigator.clipboard.writeText(text);
    toast.success("تم نسخ بيانات التواصل");
  } catch {
    toast.error("تعذر نسخ بيانات التواصل");
  }
};

const PlatformSchools = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get("status") || "";
  const searchParam = searchParams.get("search") || "";
  const cityParam = searchParams.get("city") || "";
  const createdFromParam = searchParams.get("createdFrom") || "";
  const createdToParam = searchParams.get("createdTo") || "";
  const endsFromParam = searchParams.get("endsFrom") || "";
  const endsToParam = searchParams.get("endsTo") || "";
  const sortParam = searchParams.get("sort") || "createdAt";
  const pageParam = Math.max(
    1,
    Number.parseInt(searchParams.get("page") || "1", 10) || 1
  );

  const [searchInput, setSearchInput] = useState(searchParam);
  const debounceTimerRef = useRef(null);

  const [schools, setSchools] = useState([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState(DEFAULT_COUNTS);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [menuSchool, setMenuSchool] = useState(null);

  const [activeDialog, setActiveDialog] = useState(null);
  const [dialogSchool, setDialogSchool] = useState(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [reactivateForceEndDate, setReactivateForceEndDate] = useState(false);

  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  const updateParams = useCallback(
    (updates, { resetPage = true } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          Object.entries(updates).forEach(([key, value]) => {
            const trimmed =
              value === null || value === undefined ? "" : String(value).trim();

            if (!trimmed || (key === "sort" && trimmed === "createdAt") || (key === "page" && trimmed === "1")) {
              next.delete(key);
            } else {
              next.set(key, trimmed);
            }
          });

          if (resetPage && !("page" in updates)) {
            next.delete("page");
          }

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleSearchChange = (event) => {
    const nextValue = event.target.value;
    setSearchInput(nextValue);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      updateParams({ search: nextValue }, { resetPage: true });
    }, 400);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleClearFilters = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSearchInput("");
    updateParams(
      {
        search: "",
        city: "",
        createdFrom: "",
        createdTo: "",
        endsFrom: "",
        endsTo: "",
        sort: "createdAt",
      },
      { resetPage: true }
    );
  };

  const hasActiveFilters = Boolean(
    searchParam ||
      cityParam ||
      createdFromParam ||
      createdToParam ||
      endsFromParam ||
      endsToParam ||
      (sortParam && sortParam !== "createdAt")
  );

  const loadSchools = useCallback(async () => {
    setLoading(true);
    setError("");

    const response = await getPlatformSchools({
      status: statusParam,
      search: searchParam,
      city: cityParam,
      createdFrom: createdFromParam,
      createdTo: createdToParam,
      endsFrom: endsFromParam,
      endsTo: endsToParam,
      sort: sortParam,
      page: pageParam,
      limit: PAGE_LIMIT,
    });

    if (response?.status === false) {
      if (!response?.silent) {
        const message = response?.message || "تعذر تحميل المدارس";
        setError(message);
        toast.error(message);
      }
      setLoading(false);
      return;
    }

    const payload = unwrapPayload(response?.data) || {};
    const items = extractSchools(payload);

    setSchools(items);
    setTotal(
      Number.isFinite(Number(payload?.total))
        ? Number(payload.total)
        : items.length
    );

    if (payload?.counts && typeof payload.counts === "object") {
      setCounts({
        ...DEFAULT_COUNTS,
        ...payload.counts,
      });
    }

    if (Array.isArray(payload?.cities)) {
      setCities(payload.cities.filter(Boolean));
    }

    setLoading(false);
  }, [
    statusParam,
    searchParam,
    cityParam,
    createdFromParam,
    createdToParam,
    endsFromParam,
    endsToParam,
    sortParam,
    pageParam,
  ]);

  useEffect(() => {
    loadSchools();
  }, [loadSchools]);

  const openRowMenu = (event, school) => {
    event.stopPropagation();
    setMenuAnchorEl(event.currentTarget);
    setMenuSchool(school);
  };

  const closeRowMenu = () => {
    setMenuAnchorEl(null);
    setMenuSchool(null);
  };

  const openActionDialog = (dialogName, school) => {
    closeRowMenu();
    setDialogSchool(school);
    setDialogError("");
    setReactivateForceEndDate(false);
    setActiveDialog(dialogName);
  };

  const closeActionDialog = () => {
    if (dialogLoading) return;
    setActiveDialog(null);
    setDialogSchool(null);
    setDialogError("");
    setReactivateForceEndDate(false);
  };

  const runAction = async (apiCall, successMessage, { onConflict } = {}) => {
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
    setDialogSchool(null);
    setDialogError("");
    setReactivateForceEndDate(false);

    await loadSchools();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const menuSchoolStatus = menuSchool ? getSchoolStatus(menuSchool) : "";

  return (
    <Box>
      {/* Header & Tabs */}
      <Box
        sx={{
          p: { xs: 2, md: 2.4 },
          borderRadius: "18px",
          backgroundColor: authColors.white,
          border: `1px solid ${authColors.border}`,
          boxShadow: "0 10px 28px rgba(36,74,112,0.055)",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          spacing={1.5}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
            <Box
              sx={{
                width: 45,
                height: 45,
                display: "grid",
                placeItems: "center",
                borderRadius: "14px",
                color: authColors.goldDark,
                backgroundColor: authColors.goldSoft,
              }}
            >
              <ApartmentRounded />
            </Box>

            <Box>
              <Typography
                sx={{
                  color: authColors.navyDeep,
                  fontSize: "16px",
                  fontWeight: 800,
                }}
              >
                المدارس والطلبات
              </Typography>

              <Typography
                sx={{
                  mt: 0.25,
                  color: authColors.muted,
                  fontSize: "11px",
                }}
              >
                {loading
                  ? "جاري التحميل..."
                  : `${total} نتيجة`}
              </Typography>
            </Box>
          </Box>

          <Button
            type="button"
            onClick={loadSchools}
            startIcon={<RefreshRounded />}
            sx={{
              minHeight: 40,
              px: 1.8,
              borderRadius: "12px",
              color: authColors.navy,
              backgroundColor: "rgba(36,74,112,0.07)",
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.7, mr: 0 },
            }}
          >
            تحديث
          </Button>
        </Stack>

        {/* Status Tabs */}
        <Stack
          direction="row"
          spacing={0.85}
          sx={{
            mt: 2,
            pt: 1.8,
            borderTop: `1px solid ${authColors.border}`,
            flexWrap: "wrap",
            rowGap: 0.85,
          }}
        >
          {STATUS_TABS.map((tab) => {
            const isSelected = statusParam === tab.key;
            const countValue = Number(counts[tab.countKey] ?? 0);
            const highlightGold = Boolean(tab.highlightPending && countValue > 0);

            return (
              <Button
                key={tab.key || "all"}
                type="button"
                onClick={() => updateParams({ status: tab.key }, { resetPage: true })}
                sx={{
                  minHeight: 38,
                  px: 1.4,
                  py: 0.6,
                  borderRadius: "11px",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  textTransform: "none",
                  gap: 0.8,
                  color: isSelected
                    ? highlightGold
                      ? authColors.navyDeep
                      : authColors.white
                    : highlightGold
                      ? "#8f6419"
                      : authColors.navy,
                  backgroundColor: isSelected
                    ? highlightGold
                      ? "#d3a44f"
                      : authColors.navy
                    : highlightGold
                      ? "rgba(211, 164, 79, 0.18)"
                      : "rgba(36,74,112,0.055)",
                  border: highlightGold
                    ? "1px solid #d3a44f"
                    : isSelected
                      ? `1px solid ${authColors.navy}`
                      : "1px solid transparent",
                  "&:hover": {
                    backgroundColor: isSelected
                      ? highlightGold
                        ? "#c5933e"
                        : authColors.navyDark
                      : highlightGold
                        ? "rgba(211, 164, 79, 0.28)"
                        : "rgba(36,74,112,0.11)",
                  },
                }}
              >
                <span>{tab.label}</span>
                <Box
                  component="span"
                  sx={{
                    minWidth: 22,
                    height: 20,
                    px: 0.65,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "999px",
                    fontSize: "10px",
                    fontWeight: 800,
                    color: isSelected
                      ? highlightGold
                        ? authColors.white
                        : authColors.navyDeep
                      : highlightGold
                        ? authColors.white
                        : authColors.navy,
                    backgroundColor: isSelected
                      ? highlightGold
                        ? authColors.navyDeep
                        : authColors.goldLight
                      : highlightGold
                        ? "#d3a44f"
                        : "rgba(36,74,112,0.1)",
                  }}
                >
                  {countValue}
                </Box>
              </Button>
            );
          })}
        </Stack>

        {/* Filters Row */}
        <Box
          sx={{
            mt: 1.8,
            pt: 1.8,
            borderTop: "1px dashed rgba(222,216,205,0.9)",
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "2fr 1fr 1fr 1fr",
            },
            gap: 1.2,
            alignItems: "center",
          }}
        >
          <TextField
            size="small"
            fullWidth
            value={searchInput}
            onChange={handleSearchChange}
            placeholder="ابحث بالاسم أو الهاتف أو البريد أو اسم المستخدم"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 42,
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "12px",
              },
            }}
          />

          <Select
            size="small"
            displayEmpty
            fullWidth
            value={cityParam}
            onChange={(event) =>
              updateParams({ city: event.target.value }, { resetPage: true })
            }
            sx={{
              minHeight: 42,
              borderRadius: "12px",
              backgroundColor: authColors.cream,
              fontSize: "12px",
            }}
          >
            <MenuItem value="">المدينة (الكل)</MenuItem>
            {cities.map((city) => (
              <MenuItem key={city} value={city}>
                {city}
              </MenuItem>
            ))}
          </Select>

          <Select
            size="small"
            fullWidth
            value={sortParam}
            onChange={(event) =>
              updateParams({ sort: event.target.value }, { resetPage: true })
            }
            sx={{
              minHeight: 42,
              borderRadius: "12px",
              backgroundColor: authColors.cream,
              fontSize: "12px",
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                الترتيب: {option.label}
              </MenuItem>
            ))}
          </Select>

          <Button
            type="button"
            disabled={!hasActiveFilters}
            onClick={handleClearFilters}
            startIcon={<FilterAltOffRounded />}
            sx={{
              minHeight: 42,
              borderRadius: "12px",
              color: authColors.danger,
              backgroundColor: "rgba(201,79,79,0.08)",
              fontSize: "11.5px",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": { ml: 0.7, mr: 0 },
              "&.Mui-disabled": {
                color: authColors.muted,
                backgroundColor: "rgba(126,135,145,0.08)",
              },
            }}
          >
            مسح الفلاتر
          </Button>
        </Box>

        {/* Date Range Filters */}
        <Box
          sx={{
            mt: 1.2,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1.2,
          }}
        >
          <TextField
            size="small"
            type="date"
            label="تاريخ التسجيل (من)"
            value={createdFromParam}
            onChange={(event) =>
              updateParams({ createdFrom: event.target.value }, { resetPage: true })
            }
            InputLabelProps={{ shrink: true }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 40,
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "12px",
              },
            }}
          />

          <TextField
            size="small"
            type="date"
            label="تاريخ التسجيل (إلى)"
            value={createdToParam}
            onChange={(event) =>
              updateParams({ createdTo: event.target.value }, { resetPage: true })
            }
            InputLabelProps={{ shrink: true }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 40,
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "12px",
              },
            }}
          />

          <TextField
            size="small"
            type="date"
            label="تاريخ انتهاء الاشتراك (من)"
            value={endsFromParam}
            onChange={(event) =>
              updateParams({ endsFrom: event.target.value }, { resetPage: true })
            }
            InputLabelProps={{ shrink: true }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 40,
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "12px",
              },
            }}
          />

          <TextField
            size="small"
            type="date"
            label="تاريخ انتهاء الاشتراك (إلى)"
            value={endsToParam}
            onChange={(event) =>
              updateParams({ endsTo: event.target.value }, { resetPage: true })
            }
            InputLabelProps={{ shrink: true }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 40,
                borderRadius: "12px",
                backgroundColor: authColors.cream,
                fontSize: "12px",
              },
            }}
          />
        </Box>
      </Box>

      {/* Table Card */}
      <Box
        sx={{
          mt: 2,
          overflow: "hidden",
          borderRadius: "20px",
          backgroundColor: authColors.white,
          border: `1px solid ${authColors.border}`,
          boxShadow: "0 12px 30px rgba(36,74,112,0.055)",
        }}
      >
        {error && !loading ? (
          <Box
            sx={{
              minHeight: 320,
              display: "grid",
              placeItems: "center",
              p: 3,
              textAlign: "center",
            }}
          >
            <Stack spacing={1.5} alignItems="center">
              <Typography sx={{ color: authColors.navyDeep, fontWeight: 700 }}>
                {error}
              </Typography>
              <Button
                type="button"
                onClick={loadSchools}
                startIcon={<RefreshRounded />}
                sx={{
                  borderRadius: "10px",
                  color: authColors.white,
                  backgroundColor: authColors.navy,
                  fontWeight: 800,
                  textTransform: "none",
                  "& .MuiButton-startIcon": { ml: 0.7, mr: 0 },
                }}
              >
                إعادة المحاولة
              </Button>
            </Stack>
          </Box>
        ) : (
          <Box sx={{ overflowX: "auto" }}>
            <Box
              component="table"
              sx={{
                width: "100%",
                minWidth: 1180,
                borderCollapse: "collapse",

                "& th": {
                  px: 1.6,
                  py: 1.45,
                  color: authColors.muted,
                  backgroundColor: "rgba(36,74,112,0.035)",
                  borderBottom: `1px solid ${authColors.border}`,
                  fontSize: "10.5px",
                  fontWeight: 800,
                  textAlign: "right",
                  whiteSpace: "nowrap",
                },

                "& td": {
                  px: 1.6,
                  py: 1.4,
                  color: authColors.text,
                  borderBottom: "1px solid rgba(222,216,205,0.68)",
                  fontSize: "11.5px",
                  verticalAlign: "middle",
                },

                "& tbody tr": {
                  cursor: "pointer",
                  transition: "background-color 0.2s ease",
                },

                "& tbody tr:hover": {
                  backgroundColor: "rgba(36,74,112,0.03)",
                },
              }}
            >
              <Box component="thead">
                <Box component="tr">
                  <Box component="th">المدرسة</Box>
                  <Box component="th">مقدّم الطلب</Box>
                  <Box component="th">الهاتف</Box>
                  <Box component="th">البريد</Box>
                  <Box component="th">المدينة</Box>
                  <Box component="th">تاريخ التسجيل</Box>
                  <Box component="th">الحالة</Box>
                  <Box component="th">ينتهي في</Box>
                  <Box component="th">الطلاب / المعلمون</Box>
                  <Box
                    component="th"
                    sx={{ width: 72, textAlign: "center !important" }}
                  >
                    إجراءات
                  </Box>
                </Box>
              </Box>

              <Box component="tbody">
                {loading ? (
                  Array.from({ length: 6 }).map((_, rowIndex) => (
                    <Box component="tr" key={rowIndex}>
                      {Array.from({ length: 10 }).map((__, cellIndex) => (
                        <Box component="td" key={cellIndex}>
                          <Skeleton height={24} />
                        </Box>
                      ))}
                    </Box>
                  ))
                ) : schools.length ? (
                  schools.map((school, index) => {
                    const schoolId = getSchoolId(school);
                    const status = getSchoolStatus(school);
                    const rawPhone = getSchoolPhone(school);
                    const hasPhone = Boolean(rawPhone && rawPhone !== "—");
                    const whatsAppUrl = hasPhone ? getWhatsAppUrl(rawPhone) : "";
                    const studentsCount = Number(school?.stats?.students ?? 0);
                    const teachersCount = Number(school?.stats?.teachers ?? 0);

                    return (
                      <Box
                        component="tr"
                        key={schoolId || index}
                        onClick={() =>
                          schoolId && navigate(`/platform/schools/${schoolId}`)
                        }
                      >
                        <Box component="td">
                          <Typography
                            sx={{
                              color: authColors.navyDeep,
                              fontSize: "12px",
                              fontWeight: 800,
                              lineHeight: 1.35,
                            }}
                          >
                            {getSchoolName(school)}
                          </Typography>
                          <Typography
                            sx={{
                              mt: 0.2,
                              color: authColors.muted,
                              fontSize: "10px",
                              direction: "ltr",
                              textAlign: "right",
                            }}
                          >
                            {school?.slug || "—"}
                          </Typography>
                        </Box>

                        <Box component="td">
                          <Typography sx={{ fontSize: "11.5px", fontWeight: 700 }}>
                            {getContactName(school)}
                          </Typography>
                        </Box>

                        <Box component="td" onClick={(event) => event.stopPropagation()}>
                          {hasPhone ? (
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={0.6}
                              sx={{ whiteSpace: "nowrap" }}
                            >
                              <Box
                                component="a"
                                href={`tel:${rawPhone}`}
                                sx={{
                                  color: authColors.navy,
                                  textDecoration: "none",
                                  direction: "ltr",
                                  fontWeight: 700,
                                  fontSize: "11.5px",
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
                                      backgroundColor: "rgba(22, 163, 74, 0.1)",
                                      "&:hover": {
                                        backgroundColor: "rgba(22, 163, 74, 0.2)",
                                      },
                                    }}
                                  >
                                    <WhatsApp sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </Tooltip>
                              ) : null}
                            </Stack>
                          ) : (
                            "—"
                          )}
                        </Box>

                        <Box component="td">
                          <Typography
                            sx={{
                              fontSize: "11px",
                              direction: "ltr",
                              textAlign: "right",
                              color: authColors.text,
                            }}
                          >
                            {getSchoolEmail(school)}
                          </Typography>
                        </Box>

                        <Box component="td">
                          {school?.city || "—"}
                        </Box>

                        <Box component="td" sx={{ whiteSpace: "nowrap" }}>
                          {formatGregorianDate(school?.createdAt)}
                        </Box>

                        <Box component="td">
                          <SubscriptionStatusChip
                            status={status}
                            daysLeft={school?.daysLeft}
                          />
                        </Box>

                        <Box component="td" sx={{ whiteSpace: "nowrap" }}>
                          {school?.subscriptionEndsAt ? (
                            formatGregorianDate(school.subscriptionEndsAt)
                          ) : (
                            <Typography
                              component="span"
                              sx={{ color: authColors.muted, fontSize: "11px" }}
                            >
                              بدون تاريخ
                            </Typography>
                          )}
                        </Box>

                        <Box component="td" sx={{ whiteSpace: "nowrap" }}>
                          <Stack direction="row" spacing={0.8} alignItems="center">
                            <Box
                              component="span"
                              sx={{
                                px: 0.75,
                                py: 0.2,
                                borderRadius: "8px",
                                backgroundColor: "rgba(36,74,112,0.07)",
                                color: authColors.navyDeep,
                                fontSize: "10.5px",
                                fontWeight: 800,
                              }}
                              title="الطلاب"
                            >
                              {studentsCount}
                            </Box>
                            <Typography
                              component="span"
                              sx={{ color: authColors.muted, fontSize: "10px" }}
                            >
                              /
                            </Typography>
                            <Box
                              component="span"
                              sx={{
                                px: 0.75,
                                py: 0.2,
                                borderRadius: "8px",
                                backgroundColor: "rgba(211,164,79,0.14)",
                                color: authColors.goldDark,
                                fontSize: "10.5px",
                                fontWeight: 800,
                              }}
                              title="المعلمون"
                            >
                              {teachersCount}
                            </Box>
                          </Stack>
                        </Box>

                        <Box
                          component="td"
                          onClick={(event) => event.stopPropagation()}
                          sx={{ textAlign: "center !important" }}
                        >
                          <IconButton
                            size="small"
                            aria-label="إجراءات المدرسة"
                            onClick={(event) => openRowMenu(event, school)}
                            sx={{
                              color: authColors.navy,
                              backgroundColor: "rgba(36,74,112,0.06)",
                              "&:hover": {
                                backgroundColor: "rgba(36,74,112,0.12)",
                              },
                            }}
                          >
                            <MoreVertRounded fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>
                    );
                  })
                ) : (
                  <Box component="tr">
                    <Box
                      component="td"
                      colSpan={10}
                      sx={{
                        py: "48px !important",
                        textAlign: "center !important",
                        color: `${authColors.muted} !important`,
                      }}
                    >
                      لا توجد نتائج مطابقة للبحث أو الفلاتر الحالية
                    </Box>
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        )}

        {/* Pagination Footer */}
        {!loading && !error && total > 0 && (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems="center"
            justifyContent="space-between"
            spacing={1.5}
            sx={{
              px: 2.2,
              py: 1.5,
              borderTop: `1px solid ${authColors.border}`,
              backgroundColor: "rgba(36,74,112,0.02)",
            }}
          >
            <Typography sx={{ color: authColors.muted, fontSize: "11px", fontWeight: 700 }}>
              صفحة {pageParam} من {totalPages} — إجمالي {total} مدرسة
            </Typography>

            {totalPages > 1 && (
              <Pagination
                count={totalPages}
                page={pageParam}
                onChange={(_event, nextPage) =>
                  updateParams({ page: nextPage }, { resetPage: false })
                }
                color="primary"
                shape="rounded"
                size="small"
              />
            )}
          </Stack>
        )}
      </Box>

      {/* Row Actions Menu */}
      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl && menuSchool)}
        onClose={closeRowMenu}
        PaperProps={{
          sx: {
            minWidth: 205,
            borderRadius: "14px",
            boxShadow: "0 14px 36px rgba(18,47,77,0.16)",
            border: `1px solid ${authColors.border}`,
          },
        }}
      >
        {(menuSchoolStatus === "pending" || menuSchoolStatus === "rejected") && (
          <MenuItem onClick={() => openActionDialog("approve", menuSchool)}>
            <ListItemIcon>
              <CheckCircleRounded fontSize="small" sx={{ color: "#29734A" }} />
            </ListItemIcon>
            <ListItemText primary="قبول وتفعيل" />
          </MenuItem>
        )}

        {menuSchoolStatus === "pending" && (
          <MenuItem onClick={() => openActionDialog("reject", menuSchool)}>
            <ListItemIcon>
              <BlockRounded fontSize="small" sx={{ color: "#374151" }} />
            </ListItemIcon>
            <ListItemText primary="رفض" />
          </MenuItem>
        )}

        {(menuSchoolStatus === "trialing" || menuSchoolStatus === "active") && (
          <MenuItem onClick={() => openActionDialog("renew", menuSchool)}>
            <ListItemIcon>
              <AutorenewRounded fontSize="small" sx={{ color: authColors.navy }} />
            </ListItemIcon>
            <ListItemText primary="تجديد / تمديد" />
          </MenuItem>
        )}

        {(menuSchoolStatus === "trialing" || menuSchoolStatus === "active") && (
          <MenuItem onClick={() => openActionDialog("suspend", menuSchool)}>
            <ListItemIcon>
              <PauseCircleRounded fontSize="small" sx={{ color: authColors.danger }} />
            </ListItemIcon>
            <ListItemText primary="إيقاف" />
          </MenuItem>
        )}

        {(menuSchoolStatus === "expired" || menuSchoolStatus === "suspended") && (
          <MenuItem onClick={() => openActionDialog("renew", menuSchool)}>
            <ListItemIcon>
              <AutorenewRounded fontSize="small" sx={{ color: authColors.navy }} />
            </ListItemIcon>
            <ListItemText primary="تجديد" />
          </MenuItem>
        )}

        {(menuSchoolStatus === "expired" || menuSchoolStatus === "suspended") && (
          <MenuItem onClick={() => openActionDialog("reactivate", menuSchool)}>
            <ListItemIcon>
              <PlayCircleRounded fontSize="small" sx={{ color: "#29734A" }} />
            </ListItemIcon>
            <ListItemText primary="إعادة تفعيل" />
          </MenuItem>
        )}

        {(menuSchoolStatus === "pending" || menuSchoolStatus === "rejected") && (
          <MenuItem
            onClick={() => openActionDialog("delete", menuSchool)}
            sx={{ color: authColors.danger }}
          >
            <ListItemIcon>
              <DeleteOutlineRounded fontSize="small" sx={{ color: authColors.danger }} />
            </ListItemIcon>
            <ListItemText primary="حذف الطلب" />
          </MenuItem>
        )}

        <Divider sx={{ my: 0.5 }} />

        <MenuItem
          onClick={() => {
            const schoolId = getSchoolId(menuSchool);
            closeRowMenu();
            if (schoolId) {
              navigate(`/platform/schools/${schoolId}`);
            }
          }}
        >
          <ListItemIcon>
            <OpenInNewRounded fontSize="small" sx={{ color: authColors.navy }} />
          </ListItemIcon>
          <ListItemText primary="فتح التفاصيل" />
        </MenuItem>

        <MenuItem
          onClick={() => {
            const target = menuSchool;
            closeRowMenu();
            copyContactDetails(target);
          }}
        >
          <ListItemIcon>
            <ContentCopyRounded fontSize="small" sx={{ color: authColors.muted }} />
          </ListItemIcon>
          <ListItemText primary="نسخ بيانات التواصل" />
        </MenuItem>
      </Menu>

      {/* Dialogs */}
      <SubscriptionActionDialog
        open={activeDialog === "approve" || activeDialog === "renew"}
        mode={activeDialog === "renew" ? "renew" : "approve"}
        schoolName={getSchoolName(dialogSchool)}
        currentPlan={dialogSchool?.subscriptionPlan || "pro"}
        currentEndsAt={dialogSchool?.subscriptionEndsAt || null}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onSubmit={(payload) => {
          const id = getSchoolId(dialogSchool);
          if (!id) return;
          if (activeDialog === "renew") {
            runAction(
              () => renewPlatformSchool(id, payload),
              "تم تجديد الاشتراك بنجاح"
            );
          } else {
            runAction(
              () => approvePlatformSchool(id, payload),
              "تم قبول وتفعيل المدرسة بنجاح"
            );
          }
        }}
      />

      <RejectSchoolDialog
        open={activeDialog === "reject"}
        schoolName={getSchoolName(dialogSchool)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={(payload) => {
          const id = getSchoolId(dialogSchool);
          if (!id) return;
          runAction(
            () => rejectPlatformSchool(id, payload),
            "تم رفض الطلب بنجاح"
          );
        }}
      />

      <SuspendSchoolDialog
        open={activeDialog === "suspend"}
        schoolName={getSchoolName(dialogSchool)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={(payload) => {
          const id = getSchoolId(dialogSchool);
          if (!id) return;
          runAction(
            () => suspendPlatformSchool(id, payload),
            "تم إيقاف المدرسة بنجاح"
          );
        }}
      />

      <ReactivateSchoolDialog
        open={activeDialog === "reactivate"}
        schoolName={getSchoolName(dialogSchool)}
        currentEndsAt={dialogSchool?.subscriptionEndsAt || null}
        loading={dialogLoading}
        errorMessage={dialogError}
        forceAskEndDate={reactivateForceEndDate}
        onClose={closeActionDialog}
        onConfirm={(payload) => {
          const id = getSchoolId(dialogSchool);
          if (!id) return;
          runAction(
            () => activatePlatformSchool(id, payload),
            "تمت إعادة تفعيل المدرسة بنجاح",
            {
              onConflict: () => setReactivateForceEndDate(true),
            }
          );
        }}
      />

      <DeleteSchoolRequestDialog
        open={activeDialog === "delete"}
        schoolName={getSchoolName(dialogSchool)}
        loading={dialogLoading}
        errorMessage={dialogError}
        onClose={closeActionDialog}
        onConfirm={() => {
          const id = getSchoolId(dialogSchool);
          if (!id) return;
          runAction(
            () => deletePlatformSchool(id),
            "تم حذف الطلب بنجاح"
          );
        }}
      />
    </Box>
  );
};

export default PlatformSchools;
