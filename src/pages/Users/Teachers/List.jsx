import { Button, Grid } from "@mui/material";
import {
  AssignmentIndRounded,
  CheckCircleRounded,
  Groups2Rounded,
  MenuBookRounded,
  PeopleAltRounded,
  PersonOffRounded,
  SortRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

import EntityListPage from "@/components/EntityList/EntityListPage";
import {
  HEADER_OUTLINED_BTN_SX,
  TEACHER_TABLE_BODY,
  TEACHER_TABLE_HEADERS,
  buildTeacherCsvData,
  canRoleSetPassword,
  computeTeacherStats,
  decrementPaginationTotal,
  mapTeachers,
} from "@/components/EntityList/entityList.logic";
import AdminSetPasswordDialog from "@/components/school/AdminSetPasswordDialog";
import EndTeacherServiceDialog from "@/components/school/EndTeacherServiceDialog";
import SearchFilter from "@/components/Filters/SearchFilter";
import SelectFilter from "@/components/Filters/SelectFilter";

import { deleteTeacher } from "@/APIs/users/teachers";
import { adminSetTeacherPassword } from "@/APIs/school/teachers";
import { useTeachers } from "@/utils/hooks/apis/useTeachers";
import useDebounce from "@/utils/hooks/useDebounce";
import usePermissions from "@/utils/hooks/usePermissions";

import Status from "@/utils/constants/Status";
import { getStoredRole } from "@/shared/auth/session";

const STAT_CARDS = [
  { key: "total", label: "إجمالي المعلمين", icon: <PeopleAltRounded /> },
  { key: "visible", label: "الظاهر في الصفحة", icon: <Groups2Rounded /> },
  { key: "active", label: "المعلمون النشطون", icon: <CheckCircleRounded /> },
  { key: "subjects", label: "المواد الظاهرة", icon: <MenuBookRounded /> },
];

const List = () => {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordTeacher, setPasswordTeacher] = useState(null);
  const [endServiceTeacher, setEndServiceTeacher] = useState(null);
  const [localPagination, setLocalPagination] = useState(null);

  // The school director may reset passwords too; the server admits
  // SUPERVISOR on PATCH /:id/password alongside owner and assistant.
  const canSetPassword = canRoleSetPassword(getStoredRole());

  const debouncedSearch = useDebounce(search, 700);

  const filters = useMemo(
    () => ({
      page,
      limit,
      name: debouncedSearch || undefined,
      isActive: status !== "" ? Boolean(Number(status)) : undefined,
    }),
    [page, limit, debouncedSearch, status]
  );

  const { teachers, loading, pagination } = useTeachers(filters);
  const permissions = usePermissions("teachers");
  const lecturePermissions = usePermissions("lectures");

  useEffect(() => {
    setItems(mapTeachers(teachers));
  }, [teachers]);

  useEffect(() => {
    if (pagination) {
      setLocalPagination(pagination);
    }
  }, [pagination]);

  useEffect(() => {
    setPage(1);
  }, [limit, debouncedSearch, status]);

  const currentPagination = localPagination || pagination;
  const activeFiltersCount = [search, status].filter(Boolean).length;

  const stats = useMemo(
    () => computeTeacherStats(items, currentPagination),
    [items, currentPagination]
  );

  const csvData = useMemo(() => buildTeacherCsvData(items), [items]);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
  };

  const handleDelete = async (id, setActive) => {
    if (!permissions.delete) {
      toast.error("ليس لديك صلاحية حذف المعلمين");
      return;
    }

    try {
      const response = await deleteTeacher(id);

      if (!response?.status) {
        const message = response?.message || "تعذر حذف المعلم";
        // A teacher with lectures cannot be deleted; «إنهاء الخدمة» moves
        // them in one step instead of editing each one in the timetable.
        toast.error(
          message.includes("مسند له")
            ? `${message}. لنقل حصصه إلى معلم آخر دفعة واحدة استخدم «إنهاء الخدمة» من قائمة الإجراءات (…).`
            : message
        );
        return;
      }

      toast.success("تم حذف المعلم بنجاح");

      setItems((previousItems) =>
        previousItems.filter((teacher) => teacher.id !== id)
      );

      setLocalPagination(decrementPaginationTotal);
      setActive(false);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "حدث خطأ أثناء حذف المعلم"
      );
    }
  };

  const handleServiceEnded = (result) => {
    toast.success(result?.message || "تم إنهاء خدمة المعلم");
    const endedId = endServiceTeacher?.id;
    setItems((previousItems) =>
      previousItems.map((teacher) =>
        teacher.id === endedId
          ? { ...teacher, status: "غير نشط", serviceEnded: true }
          : teacher
      )
    );
    setEndServiceTeacher(null);
  };

  const moreActions = permissions.edit
    ? [
        {
          label: "إنهاء الخدمة",
          icon: (
            <PersonOffRounded
              sx={{ color: "var(--color-danger)", fontSize: 20 }}
            />
          ),
          color: "var(--color-danger)",
          hidden: (teacher) => teacher.serviceEnded,
          onClick: setEndServiceTeacher,
        },
      ]
    : undefined;

  const openPasswordDialog = (teacher) => {
    if (!canSetPassword) return;
    setPasswordTeacher(teacher);
    setPasswordDialogOpen(true);
  };

  const closePasswordDialog = () => {
    setPasswordDialogOpen(false);
    setPasswordTeacher(null);
  };

  const handleSetPassword = (payload) =>
    adminSetTeacherPassword(passwordTeacher?.id, payload);

  return (
    <EntityListPage
      title="إدارة المعلمين"
      subtitle="عرض بيانات المعلمين وإدارتها والبحث عنها من مكان واحد."
      totalCount={currentPagination?.totalDocs ?? items.length}
      csvData={csvData}
      csvFilename="teachers.csv"
      exportDisabled={items.length === 0}
      extraHeaderActions={
        permissions.edit ? (
          <Button
            component={Link}
            to="/users/teachers/assignments"
            variant="outlined"
            startIcon={<AssignmentIndRounded />}
            sx={{
              ...HEADER_OUTLINED_BTN_SX,
              width: { xs: "100%", sm: 168 },
              "& svg": { fontSize: "19px" },
            }}
          >
            إسنادات المعلمين
          </Button>
        ) : null
      }
      canAdd={permissions.add}
      addLabel="إضافة معلم جديد"
      statCards={STAT_CARDS}
      stats={stats}
      filterTitle="البحث والتصفية"
      filterDescription="استخدم الفلاتر للوصول إلى المعلمين بسرعة."
      onResetFilters={resetFilters}
      resetDisabled={activeFiltersCount === 0}
      resetLabel="مسح الفلاتر"
      filtersContent={
        <>
          <Grid item xs={12} sm={6}>
            <SearchFilter
              value={search}
              onChange={setSearch}
              placeholder="ابحث باسم المعلم..."
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <SelectFilter
              value={status}
              onChange={setStatus}
              label="حالة المعلم"
              icon={SortRounded}
              allLabel="جميع الحالات"
              options={Status.map((item) => ({
                value: item.id.toString(),
                label: item.label,
              }))}
            />
          </Grid>
        </>
      }
      tableTitle="قائمة المعلمين"
      tableDescription="يمكنك عرض الملف أو تعديل البيانات أو حذف المعلم حسب صلاحياتك."
      tableProps={{
        headers: TEACHER_TABLE_HEADERS,
        data: items,
        loading,
        edit: permissions.edit,
        profile: permissions.read,
        body: TEACHER_TABLE_BODY,
        deleteFn: permissions.delete ? handleDelete : undefined,
        schedule: lecturePermissions.read,
        setPasswordFn: canSetPassword ? openPasswordDialog : undefined,
        moreActions,
      }}
      pagination={currentPagination}
      page={page}
      onPageChange={setPage}
      limit={limit}
      onLimitChange={setLimit}
      paginationLabel="عدد المعلمين"
      dialogs={
        <>
          <AdminSetPasswordDialog
            open={passwordDialogOpen}
            name={passwordTeacher?.name || ""}
            subjectId={passwordTeacher?.id || ""}
            onClose={closePasswordDialog}
            onSubmit={handleSetPassword}
          />

          <EndTeacherServiceDialog
            open={Boolean(endServiceTeacher)}
            teacher={endServiceTeacher}
            onClose={() => setEndServiceTeacher(null)}
            onDone={handleServiceEnded}
          />
        </>
      }
    />
  );
};

export default List;
