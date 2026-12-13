import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { getActiveAcademicYearRaw } from "@/APIs/school/academicYears";
import { fetchClassesList } from "@/APIs/school/classes";
import {
  addTeacherAssignment,
  deleteTeacherAssignment,
  fetchTeacherAssignments,
} from "@/APIs/school/lectures";
import { fetchSubjectOfferings as fetchAllSubjectOfferings } from "@/APIs/school/subjectOfferings";
import { getTermsByYearRaw } from "@/APIs/school/terms";
import { fetchTeachersList } from "@/APIs/users/teachers";
import {
  computeAssignmentStatistics,
  deriveFallbackTermsFromOfferings,
  extractEntity,
  extractList,
  filterAssignmentsBySearch,
  filterAssignmentsByTerm,
  findDuplicateAssignment,
  idOf,
  isFailed,
  messageOf,
  normalizeAssignmentRows,
  normalizeClasses,
  normalizeOfferings,
  normalizeTeachers,
  normalizeTerms,
  pickSelectedTermId,
} from "./assignments.logic";

export const useTeacherAssignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [classes, setClasses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [selectedTermId, setSelectedTermId] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const loadAssignments = useCallback(async (termId) => {
    const normalizedTermId = idOf(termId);

    if (!normalizedTermId) {
      setAssignments([]);
      return [];
    }

    const result = await fetchTeacherAssignments(
      { termId: normalizedTermId },
      { force: true }
    );

    if (result?.status === false) {
      setAssignments([]);
      throw new Error(result?.message || "تعذر تحميل إسنادات المعلمين");
    }

    const rows = extractList(result);
    setAssignments(rows);
    return rows;
  }, []);

  const loadPage = useCallback(async (preferredTermId = "") => {
    setLoading(true);
    setError("");

    try {
      const [
        teachersResult,
        offeringsResult,
        classesResult,
        activeYearResponse,
      ] = await Promise.all([
        fetchTeachersList(),
        fetchAllSubjectOfferings({}, { forceListEndpoint: true }),
        fetchClassesList(),
        getActiveAcademicYearRaw().catch(() => null),
      ]);

      const normalizedOfferingRows =
        offeringsResult?.status === false
          ? []
          : normalizeOfferings(extractList(offeringsResult));

      let termOptions = [];
      let activeYearId = "";

      try {
        const activeYear = extractEntity(activeYearResponse?.data);
        activeYearId = idOf(activeYear);

        if (activeYearId) {
          const termsResponse = await getTermsByYearRaw(activeYearId);
          termOptions = normalizeTerms(extractList(termsResponse?.data));
        }
      } catch {
        termOptions = [];
      }

      if (!termOptions.length) {
        termOptions = deriveFallbackTermsFromOfferings(normalizedOfferingRows);
      }

      const nextSelectedTermId = pickSelectedTermId(
        termOptions,
        preferredTermId
      );

      setSelectedTermId(nextSelectedTermId);

      let assignmentsResult = { status: true, data: [] };

      if (nextSelectedTermId) {
        assignmentsResult = await fetchTeacherAssignments(
          { termId: nextSelectedTermId },
          { force: true }
        );
      }

      const failures = [];

      if (assignmentsResult?.status === false) {
        failures.push(assignmentsResult?.message || "تعذر تحميل الإسنادات");
      }

      if (isFailed(teachersResult)) {
        failures.push(messageOf(teachersResult, "تعذر تحميل المعلمين"));
      }

      if (offeringsResult?.status === false) {
        failures.push(offeringsResult?.message || "تعذر تحميل عروض المواد");
      }

      if (isFailed(classesResult)) {
        failures.push(messageOf(classesResult, "تعذر تحميل الفصول"));
      }

      setAssignments(
        assignmentsResult?.status === false ? [] : extractList(assignmentsResult)
      );

      setTeachers(
        teachersResult?.status === false
          ? []
          : normalizeTeachers(extractList(teachersResult))
      );

      setOfferings(normalizedOfferingRows);
      setTerms(termOptions);

      const normalizedClassRows =
        classesResult?.status === false
          ? []
          : normalizeClasses(extractList(classesResult));

      setClasses(
        activeYearId
          ? normalizedClassRows.filter(
              (item) =>
                !item.academicYearId || item.academicYearId === activeYearId
            )
          : normalizedClassRows
      );

      if (failures.length) {
        setError(failures.join(" — "));
      }
    } catch (requestError) {
      const message = requestError?.message || "تعذر تحميل بيانات الإسنادات";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const offeringMap = useMemo(
    () => new Map(offerings.map((item) => [item.id, item])),
    [offerings]
  );

  const normalizedAssignments = useMemo(
    () => normalizeAssignmentRows(assignments, offeringMap),
    [assignments, offeringMap]
  );

  const termAssignments = useMemo(
    () => filterAssignmentsByTerm(normalizedAssignments, selectedTermId),
    [normalizedAssignments, selectedTermId]
  );

  const visibleAssignments = useMemo(
    () => filterAssignmentsBySearch(termAssignments, search),
    [termAssignments, search]
  );

  const statistics = useMemo(
    () => computeAssignmentStatistics(termAssignments),
    [termAssignments]
  );

  const handleTermChange = async (nextTermId) => {
    setSelectedTermId(nextTermId);
    setSearch("");

    try {
      setLoading(true);
      setError("");
      await loadAssignments(nextTermId);
    } catch (requestError) {
      const message = requestError?.message || "تعذر تحميل إسنادات الترم";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const createAssignment = async (form) => {
    if (!form.teacherId || !form.subjectOfferingId) {
      toast.error("اختر المعلم والمادة");
      return;
    }

    const duplicate = findDuplicateAssignment(termAssignments, form);

    if (duplicate) {
      toast.error(
        duplicate.classId
          ? "هذا المعلم لديه إسناد لهذه المادة على هذا الفصل بالفعل"
          : "هذا المعلم لديه إسناد عام لهذه المادة بالفعل"
      );
      return;
    }

    setSavingAssignment(true);

    try {
      const result = await addTeacherAssignment({
        teacherId: form.teacherId,
        subjectOfferingId: form.subjectOfferingId,
        ...(form.classId ? { classId: form.classId } : {}),
      });

      if (result?.status === false) {
        toast.error(result?.message || "تعذر إضافة الإسناد");
        return;
      }

      toast.success("تم حفظ إسناد المعلم بنجاح");
      setDialogOpen(false);
      setSelectedTermId(form.termId);
      await loadAssignments(form.termId);
    } catch (requestError) {
      toast.error(requestError?.message || "تعذر إضافة الإسناد");
    } finally {
      setSavingAssignment(false);
    }
  };

  const removeAssignment = async (item) => {
    const confirmed = window.confirm(
      `هل تريد حذف إسناد ${item.teacherName} لمادة ${item.subjectName}؟`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(item.id);

    try {
      const result = await deleteTeacherAssignment(item.id);

      if (result?.status === false) {
        toast.error(result?.message || "تعذر حذف الإسناد");
        return;
      }

      toast.success("تم حذف الإسناد");
      setAssignments((current) =>
        current.filter((assignment) => idOf(assignment) !== item.id)
      );
    } finally {
      setDeletingId("");
    }
  };

  const handleImported = async () => {
    setSearch("");
    await loadAssignments(selectedTermId);
  };

  return {
    teachers,
    offerings,
    classes,
    terms,
    selectedTermId,
    loading,
    savingAssignment,
    deletingId,
    dialogOpen,
    setDialogOpen,
    importDialogOpen,
    setImportDialogOpen,
    search,
    setSearch,
    error,
    termAssignments,
    visibleAssignments,
    statistics,
    loadPage,
    handleTermChange,
    createAssignment,
    removeAssignment,
    handleImported,
  };
};
