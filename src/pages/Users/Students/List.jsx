import { Box, Button, Chip, Grid, Stack, Typography } from "@mui/material";
import {
  CheckCircleRounded,
  Groups2Rounded,
  InsightsRounded,
  PeopleAltRounded,
  SchoolRounded,
  SortRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";

import EntityListPage from "@/components/EntityList/EntityListPage";
import {
  HEADER_OUTLINED_BTN_SX,
  STUDENT_TABLE_BODY,
  STUDENT_TABLE_HEADERS,
  buildStudentCsvData,
  canRoleSetPassword,
  computeStudentStats,
  extractEnrollmentItems,
  getReferenceId,
  mapStudents,
} from "@/components/EntityList/entityList.logic";
import AdminSetPasswordDialog from "@/components/school/AdminSetPasswordDialog";
import SearchFilter from "@/components/Filters/SearchFilter";
import SelectFilter from "@/components/Filters/SelectFilter";
import ClassFilter from "@/components/Filters/ClassFilter";

import { deleteStudent } from "@/APIs/users/students";
import { adminSetStudentPassword } from "@/APIs/school/students";
import { fetchStudentEnrollments } from "@/APIs/school/enrollments";
import { useStudents } from "@/utils/hooks/apis/useStudents";
import useDebounce from "@/utils/hooks/useDebounce";
import usePermissions from "@/utils/hooks/usePermissions";

import Status from "@/utils/constants/Status";
import { useAcademicYears } from "@/utils/hooks/apis/useAcademicYears";
import { getStoredRole } from "@/shared/auth/session";

const STAT_CARDS = [
  { key: "total", label: "إجمالي الطلاب", icon: <PeopleAltRounded /> },
  { key: "visible", label: "الظاهر في الصفحة", icon: <Groups2Rounded /> },
  { key: "active", label: "الطلاب النشطون", icon: <CheckCircleRounded /> },
  { key: "classes", label: "الفصول الظاهرة", icon: <SchoolRounded /> },
];

const List = () => {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [studentClass, setStudentClass] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [limit, setLimit] = useState(10);
  const [enrollmentsByStudentId, setEnrollmentsByStudentId] = useState({});
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordStudent, setPasswordStudent] = useState(null);

  // The school director may reset passwords too; the server admits
  // SUPERVISOR on PATCH /:id/password alongside owner and assistant.
  const canSetPassword = canRoleSetPassword(getStoredRole());

  const debouncedSearch = useDebounce(search, 700);

  const {
    academicYears = [],
    activeAcademicYear,
    loadingAcademicYears,
  } = useAcademicYears();

  const resolvedActiveAcademicYear = useMemo(() => {
    if (getReferenceId(activeAcademicYear)) {
      return activeAcademicYear;
    }

    return academicYears.find((year) => year.status === "active") || null;
  }, [activeAcademicYear, academicYears]);

  const activeAcademicYearId = useMemo(
    () => getReferenceId(resolvedActiveAcademicYear),
    [resolvedActiveAcademicYear]
  );

  const filters = useMemo(
    () => ({
      page,
      limit,
      name: debouncedSearch || undefined,
      isActive: status !== "" ? Boolean(Number(status)) : undefined,
      academicYearId: academicYear || undefined,
      classId: studentClass || undefined,
    }),
    [page, limit, debouncedSearch, status, academicYear, studentClass]
  );

  const { students, loading, pagination, setPagination } = useStudents(filters);
  const permissions = usePermissions("students");

  const academicYearOptions = useMemo(
    () =>
      academicYears.map((year) => ({
        value: year.id,
        label:
          year.status === "active" ? `${year.name} - الحالية` : year.name,
      })),
    [academicYears]
  );

  useEffect(() => {
    let cancelled = false;

    const loadEnrollments = async () => {
      const studentList = Array.isArray(students) ? students : [];

      if (!studentList.length) {
        setEnrollmentsByStudentId({});
        setEnrollmentsLoading(false);
        return;
      }

      setEnrollmentsLoading(true);

      try {
        const entries = await Promise.all(
          studentList.map(async (student) => {
            const studentId = getReferenceId(student?._id || student?.id);

            if (!studentId) {
              return ["", []];
            }

            const response = await fetchStudentEnrollments(studentId);

            if (response?.status === false) {
              return [studentId, []];
            }

            return [studentId, extractEnrollmentItems(response)];
          })
        );

        if (cancelled) return;

        setEnrollmentsByStudentId(
          Object.fromEntries(entries.filter(([studentId]) => studentId))
        );
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load student enrollments", error);
          setEnrollmentsByStudentId({});
        }
      } finally {
        if (!cancelled) {
          setEnrollmentsLoading(false);
        }
      }
    };

    loadEnrollments();

    return () => {
      cancelled = true;
    };
  }, [students]);

  useEffect(() => {
    const enrichedStudents = (Array.isArray(students) ? students : []).map(
      (student) => {
        const studentId = getReferenceId(student?._id || student?.id);
        const loadedEnrollments = enrollmentsByStudentId[studentId];

        return {
          ...student,
          enrollments: loadedEnrollments ?? student?.enrollments ?? [],
        };
      }
    );

    setItems(mapStudents(enrichedStudents));
  }, [students, enrollmentsByStudentId]);

  useEffect(() => {
    setStudentClass("");
  }, [academicYear]);

  useEffect(() => {
    setPage(1);
  }, [limit, debouncedSearch, status, academicYear, studentClass]);

  const stats = useMemo(
    () => computeStudentStats(items, pagination),
    [items, pagination]
  );

  const csvData = useMemo(() => buildStudentCsvData(items), [items]);

  const handleDelete = async (id, setActive) => {
    try {
      const response = await deleteStudent(id);

      if (!response?.status) {
        toast.error(response?.message || response || "تعذر حذف الطالب");
        return;
      }

      toast.success("تم حذف الطالب بنجاح");

      setItems((previousItems) =>
        previousItems.filter((item) => item.id !== id)
      );

      setPagination((previousPagination) => ({
        ...previousPagination,
        totalDocs: Math.max(0, (previousPagination?.totalDocs || 1) - 1),
      }));

      setActive(false);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "حدث خطأ أثناء حذف الطالب"
      );
    }
  };

  const openPasswordDialog = (student) => {
    if (!canSetPassword) return;
    setPasswordStudent(student);
    setPasswordDialogOpen(true);
  };

  const closePasswordDialog = () => {
    setPasswordDialogOpen(false);
    setPasswordStudent(null);
  };

  const handleSetPassword = (payload) =>
    adminSetStudentPassword(passwordStudent?.id, payload);

  const renderStudentCell = ({ item, keyName, displayValue }) => {
    if (keyName !== "name") {
      return null;
    }

    return (
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        spacing={0.7}
        sx={{ minWidth: 0, width: "100%" }}
      >
        <Typography
          title={displayValue}
          sx={{
            minWidth: 0,
            overflow: "hidden",
            color: "var(--color-muted)",
            fontSize: "12px",
            fontWeight: 600,
            lineHeight: 1.5,
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {displayValue}
        </Typography>

        {item?.isUnplaced && (
          <Chip
            label="غير مسجّل"
            size="small"
            sx={{
              height: 22,
              flexShrink: 0,
              color: "var(--color-gold-dark)",
              backgroundColor: "rgba(211,164,79,0.10)",
              border: "1px solid rgba(211,164,79,0.22)",
              fontSize: "9px",
              fontWeight: 800,
              "& .MuiChip-label": { px: 0.8 },
            }}
          />
        )}
      </Stack>
    );
  };

  const showActiveYearEmptyState = Boolean(
    !loading &&
      !enrollmentsLoading &&
      !loadingAcademicYears &&
      items.length === 0 &&
      pagination !== null &&
      Number(pagination?.totalDocs ?? 0) === 0 &&
      activeAcademicYearId &&
      academicYear === activeAcademicYearId &&
      !search &&
      status === "" &&
      !studentClass
  );

  return (
    <EntityListPage
      title="إدارة الطلاب"
      subtitle="عرض بيانات الطلاب وإدارتها والبحث عنها من مكان واحد."
      totalCount={pagination?.totalDocs ?? items.length}
      csvData={csvData}
      csvFilename="students.csv"
      exportDisabled={items.length === 0}
      extraHeaderActions={
        <Button
          component={Link}
          to="statistics"
          variant="outlined"
          startIcon={<InsightsRounded />}
          sx={HEADER_OUTLINED_BTN_SX}
        >
          الإحصائيات
        </Button>
      }
      canAdd={permissions.add}
      addLabel="إضافة طالب جديد"
      statCards={STAT_CARDS}
      stats={stats}
      statsMb={1.75}
      statIconRadius="14px"
      filterTitle="البحث والتصفية"
      filterDescription="استخدم الفلاتر للوصول إلى الطلاب بسرعة."
      filtersContent={
        <>
          <Grid item xs={12} sm={6} lg={3}>
            <SearchFilter
              value={search}
              onChange={setSearch}
              placeholder="ابحث باسم الطالب..."
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <SelectFilter
              value={status}
              onChange={setStatus}
              label="حالة الطالب"
              icon={SortRounded}
              allLabel="جميع الحالات"
              options={Status.map((item) => ({
                value: item.id.toString(),
                label: item.label,
              }))}
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <SelectFilter
              value={academicYear}
              onChange={setAcademicYear}
              label="السنة الدراسية"
              icon={SchoolRounded}
              allLabel="جميع السنوات"
              disabled={loadingAcademicYears}
              options={academicYearOptions}
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <ClassFilter
              classId={studentClass}
              setClassId={setStudentClass}
              academicYear={academicYear}
            />
          </Grid>
        </>
      }
      tableTitle="قائمة الطلاب"
      tableDescription="يمكنك عرض الملف أو تعديل البيانات أو حذف الطالب حسب صلاحياتك."
      tableHeaderPx={{ xs: 2, md: 2.5 }}
      tableSubtitleSize="10px"
      tableBodySx={{ p: { xs: 1, md: 1.5 }, overflowX: "auto" }}
      customTableContent={
        showActiveYearEmptyState ? (
          <Box
            sx={{
              minHeight: 180,
              display: "grid",
              placeItems: "center",
              px: 2,
              py: 4,
            }}
          >
            <Typography
              sx={{
                maxWidth: 520,
                color: "var(--color-navy-deep)",
                fontSize: "14px",
                fontWeight: 800,
                lineHeight: 1.8,
                textAlign: "center",
              }}
            >
              لا يوجد طلاب مسجّلون في السنة الحالية — جرّبي تغيير السنة من
              الفلتر
            </Typography>
          </Box>
        ) : null
      }
      tableProps={{
        headers: STUDENT_TABLE_HEADERS,
        data: items,
        loading: loading || enrollmentsLoading,
        edit: permissions.edit,
        profile: true,
        body: STUDENT_TABLE_BODY,
        renderCell: renderStudentCell,
        deleteFn: permissions.delete ? handleDelete : undefined,
        setPasswordFn: canSetPassword ? openPasswordDialog : undefined,
      }}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
      limit={limit}
      onLimitChange={setLimit}
      paginationLabel="عدد الطلاب"
      paginationPlacement="footer"
      dialogs={
        <AdminSetPasswordDialog
          open={passwordDialogOpen}
          name={passwordStudent?.name || ""}
          subjectId={passwordStudent?.id || ""}
          onClose={closePasswordDialog}
          onSubmit={handleSetPassword}
        />
      }
    />
  );
};

export default List;
