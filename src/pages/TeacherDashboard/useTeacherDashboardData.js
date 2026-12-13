import { useCallback, useEffect, useMemo, useState } from "react";

import { fetchLectures } from "@/APIs/school/lectures";
import { fetchPreparations } from "@/APIs/school/preparation";
import { fetchMyClasses } from "@/APIs/school/classes";
import { fetchStudents } from "@/APIs/school/students";
import { fetchMyTeacherProfile } from "@/APIs/users/teachers";
import { fetchExams } from "@/APIs/school/exams";
import {
  fetchProjectSubmissions,
  fetchTeacherProjects,
} from "@/APIs/school/projects";
import {
  fetchPendingLateReason,
  fetchPendingTeacherAbsenceExcuses,
} from "@/APIs/school/teacherAttendance";
import { fetchMyObservations } from "@/APIs/school/lessonObservations";
import { fetchActiveAcademicYear } from "@/APIs/school/academicYears";

import {
  extractCollection,
  extractEntity,
  filterCurrentYearEvaluations,
  filterCurrentYearLectures,
  getClassId,
  getClassRowData,
  getClassStudentCount,
  getDisplayName,
  getEvaluationSubjectLabel,
  getEvaluationTitle,
  getExamId,
  getLectureId,
  getPreparationId,
  getPreparationLectureId,
  getProjectId,
  getSlotNumber,
  getStudentId,
  getStudentName,
  getTimestamp,
  isActivityLecture,
  isLectureOnDay,
  isPendingProjectSubmission,
  normalizeId,
  resolveTeacherId,
} from "./teacherDashboard.logic";

const attachStudentCountsToClasses = async (classItems = []) => {
  const uniqueMap = new Map();

  (classItems || []).forEach((classItem) => {
    const id = getClassId(classItem);
    if (!id || uniqueMap.has(id)) return;
    uniqueMap.set(id, classItem);
  });

  return Promise.all(
    Array.from(uniqueMap.values()).map(async (classItem) => {
      const classId = getClassId(classItem);
      try {
        const response = await fetchStudents({ classId, page: 1, limit: 500 });
        const students =
          response?.status === false || typeof response === "string"
            ? []
            : extractCollection(response, ["students"]);
        return { ...classItem, __studentCount: students.length };
      } catch {
        return { ...classItem, __studentCount: getClassStudentCount(classItem) };
      }
    })
  );
};

const loadProjectSubmissionsForDashboard = async (projectList) => {
  const candidates = [...projectList]
    .filter((project) => Boolean(getProjectId(project)))
    .sort((first, second) => getTimestamp(second) - getTimestamp(first))
    .slice(0, 25);

  const results = await Promise.allSettled(
    candidates.map(async (project) => {
      const projectId = getProjectId(project);
      const response = await fetchProjectSubmissions(projectId, { limit: 500 });

      const submissions =
        response?.status === false || typeof response === "string"
          ? []
          : extractCollection(response, ["submissions", "projectSubmissions"]);

      return submissions.map((submission) => ({
        ...submission,
        dashboardProject: project,
      }));
    })
  );

  return results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : []
  );
};

const loadPreparationsForTeacher = async (teacherId, lectures) => {
  const mainResponse = await fetchPreparations({ teacherId, limit: 500 });

  let preparationList =
    mainResponse?.status === false
      ? []
      : extractCollection(mainResponse, ["preparations"]);

  if (preparationList.length === 0 && lectures.length > 0) {
    const results = await Promise.all(
      lectures.map(async (lecture) => {
        const lectureId = getLectureId(lecture);
        if (!lectureId) return [];

        const primaryResponse = await fetchPreparations({ lectureId, limit: 10 });
        const primaryList =
          primaryResponse?.status === false
            ? []
            : extractCollection(primaryResponse, ["preparations"]);

        if (primaryList.length > 0) return primaryList;

        // توافق مع النسخ القديمة من الباك التي كانت تستخدم lecture بدل lectureId.
        const legacyResponse = await fetchPreparations({ lecture: lectureId, limit: 10 });
        return legacyResponse?.status === false
          ? []
          : extractCollection(legacyResponse, ["preparations"]);
      })
    );

    preparationList = results.flat();
  }

  return preparationList;
};

export default function useTeacherDashboardData(authRoot, currentUser) {
  const teacherId = useMemo(
    () => resolveTeacherId(authRoot, currentUser),
    [authRoot, currentUser]
  );

  const [teacherProfile, setTeacherProfile] = useState(null);
  const [lectures, setLectures] = useState([]);
  const [classes, setClasses] = useState([]);
  const [preparations, setPreparations] = useState([]);
  const [exams, setExams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activeYearId, setActiveYearId] = useState("");
  const [projectSubmissions, setProjectSubmissions] = useState([]);
  const [pendingLateness, setPendingLateness] = useState(null);
  const [pendingAbsenceDays, setPendingAbsenceDays] = useState([]);
  const [pendingObservations, setPendingObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const teacherName = useMemo(() => {
    const lectureTeacher = lectures
      .map(
        (lecture) =>
          lecture?.teacher ||
          lecture?.teacherId ||
          lecture?.teacherAssignment?.teacher ||
          null
      )
      .find(Boolean);

    return (
      getDisplayName(teacherProfile, currentUser, authRoot, lectureTeacher) ||
      currentUser?.email ||
      "المعلم"
    );
  }, [teacherProfile, currentUser, authRoot, lectures]);

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!teacherId) {
        setLectures([]);
        setClasses([]);
        setPreparations([]);
        setExams([]);
        setProjects([]);
        setProjectSubmissions([]);
        setPendingLateness(null);
        setPendingAbsenceDays([]);
        setPendingObservations([]);
        setError(
          "تعذر تحديد حساب المعلم الحالي. سجّل الدخول مرة أخرى أو تأكد من وجود معرّف المعلم في بيانات الجلسة."
        );
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [
          activeYearResponse,
          profileResponse,
          lectureResponse,
          classesResponse,
          examsResponse,
          projectsResponse,
          pendingLateReasonResponse,
          pendingAbsenceResponse,
          observationsResponse,
        ] = await Promise.all([
          fetchActiveAcademicYear({ force: true }),
          fetchMyTeacherProfile(),
          fetchLectures({ teacherId, limit: 500 }, { force: true }),
          fetchMyClasses(),
          fetchExams({ page: 1, limit: 100 }),
          fetchTeacherProjects({ page: 1, limit: 100 }),
          fetchPendingLateReason(),
          fetchPendingTeacherAbsenceExcuses({ days: 14 }),
          fetchMyObservations(),
        ]);

        if (activeYearResponse?.status === false) {
          throw new Error(activeYearResponse.message || "تعذر تحديد السنة الدراسية النشطة");
        }
        const yearPayload = activeYearResponse?.data;
        const activeYear = yearPayload?.academicYear || yearPayload?.year || yearPayload;
        const yearId = normalizeId(activeYear);
        if (!yearId) {
          throw new Error("لا توجد سنة دراسية نشطة. يرجى تفعيل السنة من إعدادات المدرسة.");
        }
        setActiveYearId(yearId);

        const profile = extractEntity(profileResponse);
        if (profile) setTeacherProfile(profile);

        if (lectureResponse?.status === false) {
          throw new Error(lectureResponse?.message || "تعذر تحميل جدول المعلم");
        }

        const allLectures = extractCollection(lectureResponse, ["lectures"]);
        const classList =
          classesResponse?.status === false || typeof classesResponse === "string"
            ? []
            : extractCollection(classesResponse, ["classes"]);

        const { currentClasses, lectureList } = filterCurrentYearLectures(
          allLectures,
          classList,
          yearId
        );

        /*
         * بعض استجابات فصول المعلم لا تحتوي studentsCount.
         * لذلك نحسب العدد الحقيقي من GET /students?classId=...
         *
         * ولو قائمة /classes الخاصة بالمعلم رجعت فارغة،
         * نستخرج الفصول من حصص المعلم نفسها.
         */
        const classCandidates =
          currentClasses.length > 0
            ? currentClasses
            : lectureList
                .map((lecture) => lecture?.class || lecture?.classId)
                .filter(Boolean);

        const classesWithStudentCounts = await attachStudentCountsToClasses(classCandidates);

        const examList =
          examsResponse?.status === false || typeof examsResponse === "string"
            ? []
            : extractCollection(examsResponse, ["exams"]);

        const projectList =
          projectsResponse?.status === false || typeof projectsResponse === "string"
            ? []
            : extractCollection(projectsResponse, ["projects"]);

        const pendingLateReason =
          pendingLateReasonResponse?.status === false ||
          !pendingLateReasonResponse?.data?.pending
            ? null
            : pendingLateReasonResponse.data;

        const pendingAbsences =
          pendingAbsenceResponse?.status === false ||
          !Array.isArray(pendingAbsenceResponse?.data)
            ? []
            : pendingAbsenceResponse.data;

        const observationList =
          observationsResponse?.status === false
            ? []
            : Array.isArray(observationsResponse?.data?.items)
              ? observationsResponse.data.items
              : [];

        const [preparationList, submissionList] = await Promise.all([
          loadPreparationsForTeacher(teacherId, lectureList),
          loadProjectSubmissionsForDashboard(projectList),
        ]);

        setLectures(lectureList);
        setClasses(classesWithStudentCounts);
        setPreparations(preparationList);
        setExams(examList);
        setProjects(projectList);
        setProjectSubmissions(submissionList);
        setPendingLateness(pendingLateReason);
        setPendingAbsenceDays(pendingAbsences);
        setPendingObservations(observationList);
      } catch (requestError) {
        setLectures([]);
        setClasses([]);
        setPreparations([]);
        setExams([]);
        setProjects([]);
        setProjectSubmissions([]);
        setPendingLateness(null);
        setPendingAbsenceDays([]);
        setPendingObservations([]);
        setError(
          requestError?.message ||
            requestError?.response?.data?.message ||
            "حدث خطأ أثناء تحميل لوحة المعلم"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [teacherId]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const preparationByLecture = useMemo(() => {
    const sorted = [...preparations].sort(
      (first, second) => getTimestamp(second) - getTimestamp(first)
    );
    const map = new Map();
    sorted.forEach((preparation) => {
      const lectureId = getPreparationLectureId(preparation);
      if (lectureId && getPreparationId(preparation) && !map.has(lectureId)) {
        map.set(lectureId, preparation);
      }
    });
    return map;
  }, [preparations]);

  const enrichedLectures = useMemo(
    () =>
      lectures
        .map((lecture) => ({
          ...lecture,
          dashboardPreparation:
            preparationByLecture.get(getLectureId(lecture)) ||
            (Array.isArray(lecture?.preparation)
              ? lecture.preparation[0]
              : lecture?.preparation) ||
            null,
        }))
        .sort((first, second) => getSlotNumber(first) - getSlotNumber(second)),
    [lectures, preparationByLecture]
  );

  const today = useMemo(() => new Date(), []);

  const todayLectures = useMemo(
    () => enrichedLectures.filter((lecture) => isLectureOnDay(lecture, today)),
    [enrichedLectures, today]
  );

  // Activities (breakfast, play) are on the timetable but never prepared, so
  // they are left out of every preparation count on this page.
  const preparableLectures = useMemo(
    () => enrichedLectures.filter((lecture) => !isActivityLecture(lecture)),
    [enrichedLectures]
  );

  const preparedLectures = useMemo(
    () =>
      preparableLectures.filter((lecture) =>
        Boolean(getPreparationId(lecture.dashboardPreparation))
      ),
    [preparableLectures]
  );

  const unpreparedLectures = useMemo(
    () =>
      preparableLectures.filter(
        (lecture) => !getPreparationId(lecture.dashboardPreparation)
      ),
    [preparableLectures]
  );

  const completionRate =
    preparableLectures.length > 0
      ? Math.round((preparedLectures.length / preparableLectures.length) * 100)
      : 0;

  const nextLecture = todayLectures[0] || null;

  const lectureMap = useMemo(
    () =>
      new Map(
        enrichedLectures
          .map((lecture) => [getLectureId(lecture), lecture])
          .filter(([id]) => Boolean(id))
      ),
    [enrichedLectures]
  );

  const recentPreparations = useMemo(
    () =>
      [...preparations]
        .filter((item) => Boolean(getPreparationId(item)))
        .sort((first, second) => getTimestamp(second) - getTimestamp(first))
        .slice(0, 4)
        .map((preparation) => {
          const lectureId = getPreparationLectureId(preparation);
          const lecture =
            lectureMap.get(lectureId) ||
            (typeof preparation?.lecture === "object" ? preparation.lecture : null);
          return {
            id: getPreparationId(preparation),
            preparation,
            lecture,
          };
        }),
    [preparations, lectureMap]
  );

  const classRows = useMemo(() => {
    const source =
      classes.length > 0
        ? classes
        : enrichedLectures
            .map((lecture) => lecture?.class || lecture?.classId)
            .filter((classItem) => classItem && typeof classItem === "object");

    const map = new Map();
    source.forEach((classItem) => {
      const row = getClassRowData(classItem);
      if (!row.id || map.has(row.id)) return;
      map.set(row.id, row);
    });
    return Array.from(map.values());
  }, [classes, enrichedLectures]);

  // Dashboard totals reflect the same current-year view as the teacher lists.
  const currentExams = useMemo(
    () => filterCurrentYearEvaluations(exams, activeYearId),
    [exams, activeYearId]
  );
  const currentProjects = useMemo(
    () => filterCurrentYearEvaluations(projects, activeYearId),
    [projects, activeYearId]
  );
  const currentProjectIds = useMemo(
    () => new Set(currentProjects.map(getProjectId)),
    [currentProjects]
  );

  const pendingProjectCorrections = useMemo(
    () =>
      projectSubmissions
        .filter((submission) =>
          currentProjectIds.has(
            getProjectId(
              submission?.dashboardProject || submission?.project || submission?.projectId
            )
          )
        )
        .filter(isPendingProjectSubmission)
        .map((submission, index) => {
          const project =
            submission?.dashboardProject ||
            submission?.project ||
            submission?.projectId ||
            null;
          const projectId = getProjectId(project);

          return {
            id: `project-${projectId || "unknown"}-${getStudentId(submission) || index}`,
            type: "project",
            typeLabel: "مشروع",
            title: getEvaluationTitle(project, "مشروع بدون عنوان"),
            student: getStudentName(submission),
            subject: getEvaluationSubjectLabel(project),
            date:
              submission?.submittedAt ||
              submission?.updatedAt ||
              submission?.createdAt,
            path: projectId
              ? `/teacher/grading/projects?projectId=${projectId}&studentId=${getStudentId(submission)}`
              : "/teacher/grading/projects",
          };
        }),
    [projectSubmissions, currentProjectIds]
  );

  const pendingCorrections = useMemo(
    () =>
      [...pendingProjectCorrections].sort(
        (first, second) =>
          getTimestamp({ date: second.date }) - getTimestamp({ date: first.date })
      ),
    [pendingProjectCorrections]
  );

  const recentEvaluations = useMemo(
    () =>
      [
        ...currentExams.map((exam) => ({
          id: `exam-${getExamId(exam)}`,
          type: "exam",
          typeLabel: "اختبار",
          title: getEvaluationTitle(exam, "اختبار بدون عنوان"),
          subject: getEvaluationSubjectLabel(exam),
          date:
            exam?.updatedAt || exam?.createdAt || exam?.startDate || exam?.endDate,
          path: getExamId(exam)
            ? `/teacher/exams?examId=${getExamId(exam)}`
            : "/teacher/exams",
        })),
        ...currentProjects.map((project) => ({
          id: `project-${getProjectId(project)}`,
          type: "project",
          typeLabel: "مشروع",
          title: getEvaluationTitle(project, "مشروع بدون عنوان"),
          subject: getEvaluationSubjectLabel(project),
          date: project?.updatedAt || project?.createdAt || project?.dueDate,
          path: getProjectId(project)
            ? `/teacher/projects?projectId=${getProjectId(project)}`
            : "/teacher/projects",
        })),
      ]
        .filter((item) => item.id)
        .sort(
          (first, second) =>
            getTimestamp({ date: second.date }) - getTimestamp({ date: first.date })
        )
        .slice(0, 4),
    [currentExams, currentProjects]
  );

  return {
    teacherId,
    teacherName,
    loading,
    refreshing,
    error,
    loadDashboard,
    enrichedLectures,
    todayLectures,
    preparedLectures,
    unpreparedLectures,
    completionRate,
    nextLecture,
    recentPreparations,
    classRows,
    currentExams,
    currentProjects,
    pendingProjectCorrections,
    pendingCorrections,
    recentEvaluations,
    pendingLateness,
    pendingAbsenceDays,
    pendingObservations,
  };
}
