import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import {
  addDays,
  assignSubstitute,
  cancelAffectedCovers,
  cancelLeaveRequest,
  createLeaveRequest,
  fetchCoverage,
  fetchDutySupervisors,
  removeSubstitute,
  setDutySupervisors,
  toDateInput,
} from "@/APIs/school/duty";
import { getSchoolTeachersList } from "@/APIs/school/teachers";
import {
  computeCoveredRatio,
  getSupervisorRecord,
  isValidPlannedAbsence,
  mergeBoardWithSupervisors,
  normalizeActiveTeachers,
  normalizeSupervisorRows,
} from "./coverageBoard.logic";

export const useCoverageBoard = () => {
  const [date, setDate] = useState(() => toDateInput());
  const [planned, setPlanned] = useState(null);
  const [cancelPlanned, setCancelPlanned] = useState(null);
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [supervisorDialog, setSupervisorDialog] = useState(false);
  const [supervisorIds, setSupervisorIds] = useState([]);
  const [supervisorNotes, setSupervisorNotes] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyFrom, setHistoryFrom] = useState(() => {
    const value = new Date();
    value.setDate(value.getDate() - 6);
    return toDateInput(value);
  });
  const [historyTo, setHistoryTo] = useState(() => toDateInput());

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);

      const [response, supervisorsResponse] = await Promise.all([
        fetchCoverage(date),
        fetchDutySupervisors({ date }),
      ]);

      if (response.status) {
        const supervisorRecord = supervisorsResponse.status
          ? getSupervisorRecord(supervisorsResponse.data)
          : null;
        const merged = mergeBoardWithSupervisors(
          response.data,
          supervisorRecord
        );
        setBoard(merged.board);
        setSupervisorIds(merged.supervisorIds);
        setSupervisorNotes(merged.supervisorNotes);
      } else {
        setBoard(null);
        toast.error(response.message);
      }

      setLoading(false);
    },
    [date]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      const response = await getSchoolTeachersList();
      if (response?.status) {
        setTeachers(normalizeActiveTeachers(response.data));
      }
    })();
  }, []);

  // A fresh object literal every render would make the memo below recompute
  // regardless, so the fallback is memoised on the board itself.
  const stats = useMemo(
    () => board?.stats ?? { needCover: 0, covered: 0, uncovered: 0 },
    [board]
  );

  const coveredRatio = useMemo(() => computeCoveredRatio(stats), [stats]);

  const nextWorkingDay = async () => {
    setBusy(true);
    try {
      for (let i = 1; i <= 7; i++) {
        const next = addDays(toDateInput(), i);
        const response = await fetchCoverage(next);
        if (!response.status) {
          toast.error(response.message);
          return;
        }
        if (response.data?.isWorkingDay !== false) {
          setDate(next);
          return;
        }
      }
      toast.info("لا يوجد يوم دوام خلال الأيام السبعة المقبلة");
    } finally {
      setBusy(false);
    }
  };

  const savePlanned = async () => {
    if (
      !isValidPlannedAbsence(
        planned,
        planned?.date ? addDays(planned.date, 30) : undefined
      )
    ) {
      return;
    }
    setBusy(true);
    const response = await createLeaveRequest({
      ...planned,
      kind: "full_day",
    });
    if (response.status) {
      const count =
        response.data?.workingDays ??
        response.data?.count ??
        (Array.isArray(response.data) ? response.data.length : undefined);
      toast.success(
        count != null
          ? `تم تسجيل غياب ${
              teachers.find((t) => t.id === planned.teacherId)?.name || "المعلم"
            }: ${count} يوم دوام`
          : response.message
      );
      setPlanned(null);
      await load({ silent: true });
    } else {
      toast.error(response.message);
    }
    setBusy(false);
  };

  const removePlanned = async (scope) => {
    setBusy(true);
    const response = await cancelLeaveRequest(
      cancelPlanned.leaveRequestId || cancelPlanned._id,
      scope
    );
    if (response.status) {
      await cancelAffectedCovers(response.data, toast.error);
      setCancelPlanned(null);
      await load({ silent: true });
    } else {
      toast.error(response.message);
    }
    setBusy(false);
  };

  const handleAssign = async (teacherId) => {
    if (!target) return;

    setBusy(true);
    const response = await assignSubstitute({
      date,
      lectureId: target.lectureId,
      substituteTeacherId: teacherId,
      reason: target.reason,
    });
    if (response.status) {
      toast.success(response.message);
      setTarget(null);
      await load({ silent: true });
    } else {
      // الباك بيقول السبب بالظبط — "مشغول في نفس الخانة" مثلًا. أوضح من أي
      // رسالة عامة نكتبها هنا.
      toast.error(response.message);
    }
    setBusy(false);
  };

  const handleRemove = async (substitutionId) => {
    setBusy(true);
    const response = await removeSubstitute(substitutionId);
    setBusy(false);

    if (response.status) {
      toast.success(response.message);
      load({ silent: true });
    } else {
      toast.error(response.message);
    }
  };

  const handleSaveSupervisors = async () => {
    setBusy(true);
    const response = await setDutySupervisors({
      date,
      teacherIds: supervisorIds,
      notes: supervisorNotes,
    });
    setBusy(false);

    if (response.status) {
      toast.success(response.message);
      setSupervisorDialog(false);
      load({ silent: true });
    } else {
      toast.error(response.message);
    }
  };

  const loadSupervisorHistory = useCallback(async () => {
    if (!historyFrom || !historyTo) return;

    setHistoryLoading(true);
    const response = await fetchDutySupervisors({
      from: historyFrom,
      to: historyTo,
    });

    if (response.status) {
      setHistoryRows(normalizeSupervisorRows(response.data));
    } else {
      setHistoryRows([]);
      toast.error(response.message);
    }

    setHistoryLoading(false);
  }, [historyFrom, historyTo]);

  const openSupervisorHistory = async () => {
    setHistoryOpen(true);
    await loadSupervisorHistory();
  };

  return {
    date,
    setDate,
    planned,
    setPlanned,
    cancelPlanned,
    setCancelPlanned,
    board,
    loading,
    busy,
    target,
    setTarget,
    teachers,
    supervisorDialog,
    setSupervisorDialog,
    supervisorIds,
    setSupervisorIds,
    supervisorNotes,
    setSupervisorNotes,
    historyOpen,
    setHistoryOpen,
    historyLoading,
    historyRows,
    historyFrom,
    setHistoryFrom,
    historyTo,
    setHistoryTo,
    stats,
    coveredRatio,
    load,
    nextWorkingDay,
    savePlanned,
    removePlanned,
    handleAssign,
    handleRemove,
    handleSaveSupervisors,
    loadSupervisorHistory,
    openSupervisorHistory,
  };
};
