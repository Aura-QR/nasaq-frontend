import { Grid } from "@mui/material";
import {
  BookmarkBorderRounded,
  CheckCircleOutlineRounded,
  MenuBookRounded,
  RemoveCircleOutlineRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import EntityListPage from "@/components/EntityList/EntityListPage";
import {
  SUBJECT_TABLE_BODY,
  SUBJECT_TABLE_HEADERS,
  buildSubjectCsvData,
  computeSubjectStats,
  decrementPaginationTotal,
  mapSubjects,
} from "@/components/EntityList/entityList.logic";
import SearchFilter from "@/components/Filters/SearchFilter";

import { deleteSubject } from "@/APIs/school/subjects";
import { useSubjects } from "@/utils/hooks/apis/useSubjects";
import useDebounce from "@/utils/hooks/useDebounce";
import usePermissions from "@/utils/hooks/usePermissions";

const STAT_CARDS = [
  { key: "total", label: "إجمالي المواد", icon: <MenuBookRounded /> },
  {
    key: "visible",
    label: "الظاهر في الصفحة",
    icon: <BookmarkBorderRounded />,
  },
  {
    key: "required",
    label: "مواد أساسية",
    icon: <CheckCircleOutlineRounded />,
  },
  {
    key: "elective",
    label: "مواد اختيارية",
    icon: <RemoveCircleOutlineRounded />,
  },
];

const List = () => {
  const [items, setItems] = useState([]);
  const [searchSubjectName, setSearchSubjectName] = useState("");
  const [searchSubjectCode, setSearchSubjectCode] = useState("");
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [localPagination, setLocalPagination] = useState(null);

  const debouncedSearchName = useDebounce(searchSubjectName, 700);
  const debouncedSearchCode = useDebounce(searchSubjectCode, 700);

  const filters = useMemo(
    () => ({
      page,
      limit,
      subjectName: debouncedSearchName || undefined,
      subjectCode: debouncedSearchCode || undefined,
    }),
    [page, limit, debouncedSearchName, debouncedSearchCode]
  );

  const { subjects, loading, pagination } = useSubjects(filters);
  const permissions = usePermissions("subjects");

  useEffect(() => {
    setItems(mapSubjects(subjects));
  }, [subjects]);

  useEffect(() => {
    if (pagination) {
      setLocalPagination(pagination);
    }
  }, [pagination]);

  useEffect(() => {
    setPage(1);
  }, [limit, debouncedSearchName, debouncedSearchCode]);

  const currentPagination = localPagination || pagination;
  const activeFiltersCount = [searchSubjectName, searchSubjectCode].filter(
    Boolean
  ).length;

  const stats = useMemo(
    () => computeSubjectStats(items, currentPagination),
    [items, currentPagination]
  );

  const csvData = useMemo(() => buildSubjectCsvData(items), [items]);

  const resetFilters = () => {
    setSearchSubjectName("");
    setSearchSubjectCode("");
    setPage(1);
  };

  const handleDelete = async (id, setActive) => {
    try {
      const response = await deleteSubject(id);

      if (!response?.status) {
        toast.error(response?.message || response || "تعذر حذف المادة");
        return;
      }

      toast.success("تم حذف المادة بنجاح");

      setItems((previousItems) =>
        previousItems.filter((item) => item.id !== id)
      );

      setLocalPagination(decrementPaginationTotal);
      setActive(false);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "حدث خطأ أثناء حذف المادة"
      );
    }
  };

  return (
    <EntityListPage
      title="إدارة المواد الدراسية"
      subtitle="أنشئ المواد وحدد المواد الأساسية والاختيارية المستخدمة في احتساب نجاح الطلاب وترحيلهم."
      totalCount={currentPagination?.totalDocs ?? items.length}
      csvData={csvData}
      csvFilename="subjects.csv"
      exportDisabled={items.length === 0}
      canAdd={permissions.add}
      addLabel="إضافة مادة جديدة"
      addSmWidth={180}
      statCards={STAT_CARDS}
      stats={stats}
      filterTitle="البحث في المواد"
      filterDescription="ابحث باسم المادة أو بالكود الكامل."
      onResetFilters={resetFilters}
      resetDisabled={activeFiltersCount === 0}
      resetLabel="مسح البحث"
      filterGridPt={0}
      filtersContent={
        <>
          <Grid item xs={12} sm={6}>
            <SearchFilter
              value={searchSubjectName}
              onChange={setSearchSubjectName}
              placeholder="ابحث باسم المادة..."
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <SearchFilter
              value={searchSubjectCode}
              onChange={setSearchSubjectCode}
              placeholder="ابحث بكود المادة..."
            />
          </Grid>
        </>
      }
      tableTitle="قائمة المواد"
      tableDescription="عدّل بيانات المادة أو احذفها حسب الصلاحيات المتاحة."
      tableProps={{
        headers: SUBJECT_TABLE_HEADERS,
        data: items,
        loading,
        edit: permissions.edit,
        body: SUBJECT_TABLE_BODY,
        deleteFn: permissions.delete ? handleDelete : undefined,
      }}
      pagination={currentPagination}
      page={page}
      onPageChange={setPage}
      limit={limit}
      onLimitChange={setLimit}
      paginationLabel="عدد المواد"
    />
  );
};

export default List;
