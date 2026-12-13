import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuthUser } from "react-auth-kit";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "react-toastify";

import {
  fetchCurriculumLessons,
  getCurriculumUnitsRaw,
} from "@/APIs/school/curriculum";
import { fetchExams, fetchTeacherExams } from "@/APIs/school/exams";
import {
  fetchLectures,
  fetchSingleLecture,
  getLectureByIdRaw,
} from "@/APIs/school/lectures";
import { addLibraryResource, fetchLibraries } from "@/APIs/school/library";
import {
  addPreparation,
  addPreparationFiles,
  addPreparationResource,
  deletePreparation,
  deletePreparationResource,
  editPreparation,
  fetchPreparationReferenceLists,
  fetchPreparations,
  fetchSinglePreparation,
  getPreparationByIdRaw,
  reviewPreparation,
  submitPreparation,
} from "@/APIs/school/preparation";
import { fetchProjects, fetchTeacherProjects } from "@/APIs/school/projects";
import {
  fetchSingleSubjectOffering,
  getSubjectOfferingByIdRaw,
} from "@/APIs/school/subjectOfferings";
import usePermissions from "@/utils/hooks/usePermissions";
import {
  ASSIGNMENT_GROUPS,
  EMPTY_FORM,
  EMPTY_LECTURE_CONTEXT,
  MAX_ATTACHMENT_SIZE,
  RESOURCE_TYPE_BY_GROUP,
  SCHOOL_ADMIN_ROLES,
  STATUS_META,
  clearDraftCache,
  dateOnlyToIso,
  extractEntity,
  extractList,
  getCurrentUser,
  getLectureClassId,
  getName,
  getReferenceLists,
  getStatus,
  getStructuredForm,
  groupResources,
  isStructuredPreparationComplete,
  makeChangedPayload,
  matchesPreparationContext,
  normalizeAssignmentItems,
  normalizeId,
  normalizeObjectiveRows,
  normalizeRole,
  readDraftCache,
  snapshot,
  startOfWeek,
  todayAtSchool,
  validatePreparationForm,
  writeDraftCache,
} from "./structuredPreparation.logic";

const resolveLectureCurriculumContext = async (lecture) => {
  if (!lecture || typeof lecture !== "object") {
    return {
      lecture: lecture || null,
      context: { ...EMPTY_LECTURE_CONTEXT },
    };
  }

  const rawOffering = lecture?.subjectOfferingId || lecture?.subjectOffering;
  const offeringId = normalizeId(rawOffering);
  let offering =
    rawOffering && typeof rawOffering === "object" && !Array.isArray(rawOffering)
      ? rawOffering
      : {};

  const offeringHasSubjectAndGrade = (value) =>
    Boolean(
      normalizeId(value?.subjectId || value?.subject) &&
        normalizeId(value?.gradeLevelId || value?.gradeLevel)
    );

  // The lecture endpoint normally returns the offering populated. Some list/detail
  // variants only return its id, so resolve the offering explicitly in that case.
  if (offeringId && !offeringHasSubjectAndGrade(offering)) {
    const response = await fetchSingleSubjectOffering(offeringId);
    if (response?.status) {
      const resolvedOffering = extractEntity(response);
      if (resolvedOffering && typeof resolvedOffering === "object") {
        offering = {
          ...offering,
          ...resolvedOffering,
        };
      }
    }
  }

  const subjectNode = offering?.subjectId || offering?.subject || null;
  const gradeNode = offering?.gradeLevelId || offering?.gradeLevel || null;

  const subjectId = normalizeId(subjectNode);
  const gradeLevelId = normalizeId(gradeNode);

  const normalizedOffering = {
    ...offering,
    ...(offeringId ? { _id: offering?._id || offeringId } : {}),
  };

  const normalizedLecture = {
    ...lecture,
    subjectOfferingId: normalizedOffering,
    subjectOffering: normalizedOffering,
  };

  return {
    lecture: normalizedLecture,
    context: {
      subjectId,
      subjectName:
        getName(subjectNode) ||
        String(
          subjectNode?.subjectName ||
            offering?.subjectName ||
            lecture?.subjectName ||
            ""
        ).trim() ||
        "المادة",
      subjectOfferingId: offeringId || normalizeId(normalizedOffering),
      gradeLevelId,
      gradeName:
        getName(gradeNode) ||
        String(
          gradeNode?.gradeName ||
            offering?.gradeLevelName ||
            offering?.gradeName ||
            lecture?.gradeName ||
            ""
        ).trim() ||
        "الصف الدراسي",
    },
  };
};

export const useStructuredPreparation = ({ mode = "create" } = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const authUser = useAuthUser();
  const currentUser = getCurrentUser(authUser);
  const currentTeacherId = normalizeId(currentUser?.teacherId || currentUser);
  const role = normalizeRole(currentUser?.role);
  const preparationPermissions = usePermissions("preparation");
  const canReviewPreparation = usePermissions("preparation", "review");
  const teacherPortal = location.pathname.startsWith("/teacher/");
  const explicitId = mode === "create" ? "" : normalizeId(params?.id);
  const preselectedLectureId = String(searchParams.get("lectureId") || "").trim();
  const requestedReturnTo = String(searchParams.get("returnTo") || "").trim();

  /*
   * الأسبوع الافتراضي هو الجاري، وهو ما كان الخادم يفترضه ضمنًا من قبل، فلا
   * يتغيّر شيء على من يُحضّر لأسبوعه. الجديد أن بالإمكان اختيار غيره.
   */
  const currentWeek = useMemo(() => startOfWeek(todayAtSchool()), []);
  const requestedWeek = startOfWeek(
    String(searchParams.get("weekOf") || "").trim() || currentWeek
  );
  const safeReturnTo =
    requestedReturnTo.startsWith("/teacher/") || requestedReturnTo.startsWith("/school/")
      ? requestedReturnTo
      : teacherPortal
        ? "/teacher/preparations"
        : "/school/preparation";

  const [weekOf, setWeekOf] = useState(requestedWeek);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preparationId, setPreparationId] = useState(() =>
    mode === "create" ? "" : explicitId
  );
  const [preparationStatus, setPreparationStatus] = useState("draft");
  const [preparationRecord, setPreparationRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewDialog, setReviewDialog] = useState(false);
  const [reviewDraft, setReviewDraft] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [deletingPreparation, setDeletingPreparation] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [step, setStep] = useState(1);
  const [lectures, setLectures] = useState([]);
  const [lecture, setLecture] = useState(null);
  const [lectureContext, setLectureContext] = useState(EMPTY_LECTURE_CONTEXT);
  const [units, setUnits] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);
  const [curriculumMessage, setCurriculumMessage] = useState("");
  const [referenceLists, setReferenceLists] = useState({ strategies: [], aids: [] });
  const [libraryItems, setLibraryItems] = useState([]);
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryDialog, setLibraryDialog] = useState(false);
  const [libraryDraft, setLibraryDraft] = useState({ title: "", link: "", file: null });
  const [librarySaving, setLibrarySaving] = useState(false);
  const [assignmentDialog, setAssignmentDialog] = useState(null);
  const [assignmentEditIndex, setAssignmentEditIndex] = useState(null);
  const [assignmentDraft, setAssignmentDraft] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    totalGrade: "",
    link: "",
  });
  const [examOptions, setExamOptions] = useState([]);
  const [examLoading, setExamLoading] = useState(false);
  const [projectOptions, setProjectOptions] = useState([]);
  const [projectLoading, setProjectLoading] = useState(false);
  const [resourceSaving, setResourceSaving] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [existingFiles, setExistingFiles] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [suggestedObjectives, setSuggestedObjectives] = useState(false);

  const savedSnapshotRef = useRef(snapshot(EMPTY_FORM));
  const lastSaveRef = useRef(null);
  const dirtyRef = useRef(false);
  const objectivePrefillLessonRef = useRef("");
  const mountedRef = useRef(true);
  const createDraftPromiseRef = useRef(null);
  const savePromiseRef = useRef(null);
  const preparationIdRef = useRef("");
  const autosaveCreateBlockedRef = useRef(false);

  const subject = useMemo(
    () => ({
      id: lectureContext.subjectId,
      name: lectureContext.subjectName || "المادة",
      offeringId: lectureContext.subjectOfferingId,
    }),
    [lectureContext]
  );
  const grade = useMemo(
    () => ({
      id: lectureContext.gradeLevelId,
      name: lectureContext.gradeName || "الصف الدراسي",
    }),
    [lectureContext]
  );
  const currentSnapshot = useMemo(() => snapshot(form), [form]);
  const dirty = currentSnapshot !== savedSnapshotRef.current || Boolean(attachment);
  const teacherFormComplete = useMemo(
    () => isStructuredPreparationComplete(form),
    [form]
  );
  const teacherPreparationComplete = teacherFormComplete && !dirty;
  const readOnly =
    mode === "view" || (!teacherPortal && preparationStatus === "pending");
  const editable =
    mode !== "view" && (teacherPortal || preparationStatus !== "pending");
  const canPickLecture = mode === "create" && !preselectedLectureId && !preparationId;
  const canReview =
    !teacherPortal &&
    mode === "view" &&
    preparationStatus === "pending" &&
    canReviewPreparation;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    preparationIdRef.current = normalizeId(preparationId);
  }, [preparationId]);

  const updateForm = useCallback((patch) => {
    setForm((current) => ({ ...current, ...patch }));
  }, []);

  useEffect(() => {
    if (mode !== "create") return undefined;
    const lectureId = normalizeId(form.lecture);
    if (!lectureId) return undefined;

    const timer = window.setTimeout(() => {
      writeDraftCache(lectureId, form);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [form, mode]);

  const goBack = useCallback(() => {
    if (dirty && !window.confirm("لديك تغييرات لم يتم حفظها. هل تريد المغادرة؟")) {
      return;
    }
    navigate(safeReturnTo);
  }, [dirty, navigate, safeReturnTo]);

  const navigateAway = useCallback(
    (target) => {
      if (dirty && !window.confirm("لديك تغييرات لم يتم حفظها. هل تريد المغادرة؟")) {
        return;
      }
      navigate(target);
    },
    [dirty, navigate]
  );

  const editCurrentPreparation = useCallback(() => {
    const id = normalizeId(preparationIdRef.current || preparationId);
    if (!id) return;
    navigate(
      `/teacher/preparations/edit/${id}?returnTo=${encodeURIComponent(safeReturnTo)}`
    );
  }, [navigate, preparationId, safeReturnTo]);

  const deleteCurrentPreparation = useCallback(async () => {
    const id = normalizeId(preparationIdRef.current || preparationId);
    if (!id || deletingPreparation) return;

    if (!window.confirm("هل تريد حذف هذا التحضير؟")) return;

    setDeletingPreparation(true);
    try {
      const response = await deletePreparation(id);
      if (!response?.status) {
        toast.error(response?.message || "تعذر حذف التحضير");
        return;
      }

      clearDraftCache(form.lecture);
      toast.success("تم حذف التحضير");
      navigate(safeReturnTo, { replace: true });
    } finally {
      setDeletingPreparation(false);
    }
  }, [deletingPreparation, form.lecture, navigate, preparationId, safeReturnTo]);

  useEffect(() => {
    const beforeUnload = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  useEffect(() => () => {
    mountedRef.current = false;
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const refsPromise = fetchPreparationReferenceLists();
        let initialPreparation = null;
        let lectureId = preselectedLectureId;
        const cachedDraft = !explicitId && lectureId
          ? readDraftCache(lectureId)
          : null;

        if (explicitId) {
          // اقرأ detail الخام مباشرة من Axios. صفحة العرض تعتمد على read model
          // الكامل (lesson/resources/digitalContent/review fields)، وبعض helpers
          // القديمة كانت تطبع envelope بشكل مختلف حسب النسخة.
          const prepHttpResponse = await getPreparationByIdRaw(explicitId);
          const prepEnvelope = prepHttpResponse?.data || {};
          if (prepEnvelope?.status === false) {
            toast.error(prepEnvelope?.message || "تعذر تحميل التحضير");
            return;
          }
          initialPreparation =
            prepEnvelope?.data &&
            !Array.isArray(prepEnvelope.data) &&
            typeof prepEnvelope.data === "object"
              ? prepEnvelope.data
              : prepEnvelope;
          lectureId = normalizeId(initialPreparation?.lecture || initialPreparation?.lectureId);
        } else if (lectureId) {
          /*
           * /add can be revisited or remounted after the first draft POST.
           * Re-open the existing preparation for this exact lecture instead of
           * starting from EMPTY_FORM again. This is what keeps the chosen unit
           * and lesson visible after the first save.
           */
          const existingResponse = await fetchPreparations({
            lectureId,
            page: 1,
            limit: 20,
          });

          if (existingResponse?.status) {
            const matching = extractList(existingResponse, ["preparations"])
              .filter(
                (item) =>
                  normalizeId(item?.lecture || item?.lectureId) ===
                  normalizeId(lectureId)
              )
              .sort((a, b) => {
                const aTime = Date.parse(a?.updatedAt || a?.createdAt || 0) || 0;
                const bTime = Date.parse(b?.updatedAt || b?.createdAt || 0) || 0;
                return bTime - aTime;
              });

            const existingId = normalizeId(matching[0]);
            if (existingId) {
              const prepHttpResponse = await getPreparationByIdRaw(existingId);
              const prepEnvelope = prepHttpResponse?.data || {};
              if (prepEnvelope?.status !== false) {
                initialPreparation =
                  prepEnvelope?.data &&
                  !Array.isArray(prepEnvelope.data) &&
                  typeof prepEnvelope.data === "object"
                    ? prepEnvelope.data
                    : prepEnvelope;
                lectureId = normalizeId(
                  initialPreparation?.lecture ||
                    initialPreparation?.lectureId ||
                    lectureId
                );
              }
            }
          }
        }

        let lectureRows = [];
        let initialLectureContext = null;
        if (lectureId) {
          const lectureResponse = await fetchSingleLecture(lectureId, { force: true });
          if (lectureResponse?.status) {
            // Resolve the curriculum context from the exact lecture detail
            // response once and keep that exact result. Do not recompute it
            // from a second state snapshot during initial render.
            const rawLecture = extractEntity(lectureResponse);
            const resolvedLecture = await resolveLectureCurriculumContext(rawLecture);
            lectureRows = [resolvedLecture.lecture].filter(Boolean);
            initialLectureContext = resolvedLecture.context;
          }
        } else {
          const filters = SCHOOL_ADMIN_ROLES.includes(role)
            ? {}
            : { teacherId: currentTeacherId };
          const lectureResponse = await fetchLectures(filters, { force: true });
          if (lectureResponse?.status) {
            lectureRows = extractList(lectureResponse, ["lectures"]);
          }
        }

        const refsResponse = await refsPromise;
        if (!active) return;

        setReferenceLists(getReferenceLists(refsResponse));
        setLectures(lectureRows.filter((item) => normalizeId(item)));

        if (lectureId) {
          const selectedLecture =
            lectureRows.find((item) => normalizeId(item) === lectureId) ||
            lectureRows[0] ||
            null;
          setLecture(selectedLecture);
          if (selectedLecture && initialLectureContext) {
            setLectureContext(initialLectureContext);
          }
        }

        if (initialPreparation) {
          let normalized = getStructuredForm(initialPreparation);

          // If the add screen was remounted while a PATCH was still finishing,
          // the server detail may briefly lag behind what the teacher had on
          // screen. Restore only a newer session snapshot for editable drafts.
          const serverUpdatedAt =
            Date.parse(initialPreparation?.updatedAt || initialPreparation?.createdAt || 0) ||
            0;
          const cachedUpdatedAt = Number(cachedDraft?.updatedAt || 0);
          const status = getStatus(initialPreparation);
          if (
            cachedDraft?.form &&
            cachedUpdatedAt > serverUpdatedAt &&
            ["draft", "needs_revision"].includes(status)
          ) {
            normalized = {
              ...normalized,
              ...cachedDraft.form,
              lecture: lectureId || normalized.lecture,
            };
          }

          setForm(normalized);
          savedSnapshotRef.current = snapshot(normalized);
          objectivePrefillLessonRef.current = normalizeId(normalized.lessonId);
          const initialPreparationId = normalizeId(initialPreparation);
          preparationIdRef.current = initialPreparationId;
          setPreparationId(initialPreparationId);
          setPreparationStatus(getStatus(initialPreparation));
          setPreparationRecord(initialPreparation);
          setReviewNote(String(initialPreparation?.reviewNote || ""));
          setExistingFiles(
            extractList(
              { data: initialPreparation?.files || initialPreparation?.attachments || [] },
              ["files", "attachments"]
            )
          );
        } else {
          const cachedForm = cachedDraft?.form;
          const initial = cachedForm
            ? { ...EMPTY_FORM, ...cachedForm, lecture: lectureId || cachedForm.lecture || "" }
            : { ...EMPTY_FORM, lecture: lectureId || "" };
          setForm(initial);
          savedSnapshotRef.current = snapshot(initial);
        }
      } catch (error) {
        toast.error(error?.response?.data?.message || "تعذر فتح نموذج التحضير");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [explicitId, preselectedLectureId, role, currentTeacherId]);

  useEffect(() => {
    const targetLectureId = normalizeId(form.lecture);
    let cancelled = false;

    if (!targetLectureId) {
      setLecture(null);
      setLectureContext(EMPTY_LECTURE_CONTEXT);
      setUnits([]);
      setLessons([]);
      setCurriculumMessage("");
      return () => {
        cancelled = true;
      };
    }

    const run = async () => {
      setCurriculumLoading(true);
      setCurriculumMessage("");

      try {
        // Use the shared Axios instance directly here so we consume the exact
        // backend envelope visible in DevTools, independent of any lecture API
        // helper normalization/caching version.
        const lectureHttpResponse = await getLectureByIdRaw(targetLectureId);
        if (cancelled) return;

        const lectureEnvelope = lectureHttpResponse?.data || {};
        if (lectureEnvelope?.status === false) {
          setUnits([]);
          setLessons([]);
          setCurriculumMessage(
            lectureEnvelope?.message || "تعذر تحميل بيانات الحصة"
          );
          return;
        }

        const rawLecture =
          lectureEnvelope?.data && typeof lectureEnvelope.data === "object"
            ? lectureEnvelope.data
            : lectureEnvelope;

        let rawOffering =
          rawLecture?.subjectOfferingId || rawLecture?.subjectOffering || null;
        const offeringId = normalizeId(rawOffering);
        let offering =
          rawOffering &&
          typeof rawOffering === "object" &&
          !Array.isArray(rawOffering)
            ? rawOffering
            : {};

        const hasSubjectAndGrade = (value) =>
          Boolean(
            normalizeId(value?.subjectId || value?.subject) &&
              normalizeId(value?.gradeLevelId || value?.gradeLevel)
          );

        if (offeringId && !hasSubjectAndGrade(offering)) {
          const offeringHttpResponse = await getSubjectOfferingByIdRaw(offeringId);
          if (cancelled) return;

          const offeringEnvelope = offeringHttpResponse?.data || {};
          if (offeringEnvelope?.status !== false) {
            const offeringPayload =
              offeringEnvelope?.data && typeof offeringEnvelope.data === "object"
                ? offeringEnvelope.data
                : offeringEnvelope;
            if (offeringPayload && typeof offeringPayload === "object") {
              offering = { ...offering, ...offeringPayload };
              rawOffering = offering;
            }
          }
        }

        const subjectNode = offering?.subjectId || offering?.subject || null;
        const gradeNode = offering?.gradeLevelId || offering?.gradeLevel || null;
        const subjectId = normalizeId(subjectNode);
        const gradeLevelId = normalizeId(gradeNode);
        const subjectName =
          String(
            subjectNode?.subjectName ||
              subjectNode?.name ||
              offering?.subjectName ||
              ""
          ).trim() || "المادة";
        const gradeName =
          String(
            gradeNode?.name ||
              gradeNode?.gradeName ||
              offering?.gradeLevelName ||
              offering?.gradeName ||
              ""
          ).trim() || "الصف الدراسي";

        const normalizedOffering = {
          ...offering,
          ...(offeringId ? { _id: offering?._id || offeringId } : {}),
        };
        const nextLecture = {
          ...rawLecture,
          subjectOfferingId: normalizedOffering,
          subjectOffering: normalizedOffering,
        };

        // Update the visible subject/grade immediately from the exact backend
        // paths before any curriculum request.
        setLecture(nextLecture);
        setLectureContext({
          subjectId,
          subjectName,
          subjectOfferingId: offeringId || normalizeId(normalizedOffering),
          gradeLevelId,
          gradeName,
        });

        setLectures((current) => {
          const exists = current.some(
            (item) => normalizeId(item) === targetLectureId
          );
          if (exists) {
            return current.map((item) =>
              normalizeId(item) === targetLectureId ? nextLecture : item
            );
          }
          return nextLecture ? [nextLecture, ...current] : current;
        });

        if (!subjectId || !gradeLevelId) {
          setUnits([]);
          setLessons([]);
          setCurriculumMessage(
            "تعذر تحديد مادة أو صف الحصة — راجع إعداد عرض المادة"
          );
          return;
        }

        // Also call curriculum directly with the exact IDs read above so this
        // path cannot be blocked by a stale helper/cache response.
        const unitsHttpResponse = await getCurriculumUnitsRaw({
          subjectId,
          gradeLevelId,
        });
        if (cancelled) return;

        const unitsEnvelope = unitsHttpResponse?.data || {};
        if (unitsEnvelope?.status === false) {
          setUnits([]);
          setLessons([]);
          setCurriculumMessage(
            unitsEnvelope?.message || "تعذر تحميل وحدات المنهج"
          );
          return;
        }

        const unitsPayload =
          unitsEnvelope?.data !== undefined ? unitsEnvelope.data : unitsEnvelope;
        const rows = Array.isArray(unitsPayload)
          ? unitsPayload
          : Array.isArray(unitsPayload?.units)
            ? unitsPayload.units
            : [];

        setUnits(rows);
        setLessons([]);
        setCurriculumMessage(
          rows.length
            ? ""
            : "لم يتم إعداد دروس هذه المادة بعد — تواصل مع إدارة المدرسة"
        );
      } catch (error) {
        if (cancelled) return;
        setUnits([]);
        setLessons([]);
        setCurriculumMessage(
          error?.response?.data?.message ||
            error?.message ||
            "تعذر تحميل بيانات مادة وصف الحصة"
        );
      } finally {
        if (!cancelled) setCurriculumLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [form.lecture]);

  useEffect(() => {
    if (!form.unitId) {
      setLessons([]);
      return;
    }
    let active = true;
    const run = async () => {
      setCurriculumLoading(true);
      const response = await fetchCurriculumLessons(form.unitId);
      if (!active) return;
      if (response?.status) {
        setLessons(extractList(response, ["lessons"]));
      } else {
        setLessons([]);
        toast.error(response?.message || "تعذر تحميل الدروس");
      }
      setCurriculumLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [form.unitId]);

  useEffect(() => {
    const selectedLessonId = normalizeId(form.lessonId);
    if (!selectedLessonId || normalizeId(form.unitId) || !units.length) {
      return undefined;
    }

    let active = true;

    const recoverUnitForLesson = async () => {
      for (const unit of units) {
        const unitId = normalizeId(unit);
        if (!unitId) continue;

        const response = await fetchCurriculumLessons(unitId);
        if (!active) return;
        if (!response?.status) continue;

        const unitLessons = extractList(response, ["lessons"]);
        const selectedLesson = unitLessons.find(
          (lesson) => normalizeId(lesson) === selectedLessonId
        );

        if (!selectedLesson) continue;

        setLessons(unitLessons);
        setForm((current) => ({
          ...current,
          unitId,
          lessonId: selectedLessonId,
          lessonTitle: current.lessonTitle || getName(selectedLesson),
        }));
        return;
      }
    };

    recoverUnitForLesson();
    return () => {
      active = false;
    };
  }, [form.lessonId, form.unitId, units]);

  useEffect(() => {
    if (!form.lessonId) return;
    const selected = lessons.find(
      (item) => normalizeId(item) === normalizeId(form.lessonId)
    );
    if (!selected) return;

    const title = getName(selected);
    if (title && title !== form.lessonTitle) {
      setForm((current) => ({
        ...current,
        lessonTitle: title,
      }));
    }
  }, [form.lessonId, form.lessonTitle, lessons]);

  useEffect(() => {
    if (!subject.offeringId) {
      setLibraryItems([]);
      return;
    }

    let active = true;

    const run = async () => {
      setLibraryLoading(true);

      const response = await fetchLibraries(
        {
          subjectOfferingId: subject.offeringId,
          limit: 500,
        },
        { force: true }
      );

      if (!active) return;

      if (response?.status) {
        setLibraryItems(
          extractList(response, ["library", "libraries", "items"])
        );
      } else {
        setLibraryItems([]);
      }

      setLibraryLoading(false);
    };

    run();

    return () => {
      active = false;
    };
  }, [subject.offeringId]);

  const createDraftRecord = useCallback(
    async ({ silent = false } = {}) => {
      const existingPreparationId = normalizeId(
        preparationIdRef.current || preparationId
      );

      if (existingPreparationId) {
        return existingPreparationId;
      }

      const lectureId = normalizeId(form.lecture);

      if (!lectureId) {
        if (!silent) {
          toast.error("اختر الحصة الدراسية أولًا");
        }
        return false;
      }

      if (silent && autosaveCreateBlockedRef.current) {
        return false;
      }

      if (createDraftPromiseRef.current) {
        return createDraftPromiseRef.current;
      }

      if (!silent) {
        autosaveCreateBlockedRef.current = false;
      }

      const createPromise = (async () => {
        const response = await addPreparation({
          lecture: lectureId,
          /*
           * كان هذا السطر ناقصًا، فيُسند الخادم كل تحضير إلى الأسبوع
           * الجاري. المعلمة التي تُحضّر يوم الجمعة للأسبوع التالي كان
           * عملها يُقيَّد على الأسبوع الذي هي فيه، ويظل الأسبوع الذي
           * حضّرت له فارغًا.
           */
          weekOf,
        });

        if (!response?.status) {
          if (!response?.statusCode || Number(response.statusCode) >= 500) {
            /*
             * لا نعيد POST تلقائيًا بعد فشل شبكة مبهم؛
             * المستخدم يستطيع المحاولة يدويًا بعد التحقق.
             */
            autosaveCreateBlockedRef.current = true;
          }

          if (!silent) {
            toast.error(response?.message || "تعذر إنشاء مسودة التحضير");
          }
          return false;
        }

        const created =
          response?.data &&
          !Array.isArray(response.data) &&
          typeof response.data === "object"
            ? response.data
            : extractEntity(response);

        let id = normalizeId(created?._id || created?.id);

        /*
         * lectureId و preparationId كيانان مختلفان تمامًا.
         * لا نستخدم معرّف الحصة إطلاقًا كمعرّف للتحضير.
         * لو response قديم/غير متوقع لم يرجع _id واضحًا، نبحث عن
         * المسودة التي أنشئت لهذه الحصة بدل PATCH على lectureId.
         */
        if (!id || id === lectureId) {
          const lookupResponse = await fetchPreparations({
            lectureId,
            limit: 20,
          });

          if (lookupResponse?.status) {
            const matches = extractList(lookupResponse, ["preparations"]);

            const matchingPreparation = matches.find(
              (item) => normalizeId(item?.lecture || item?.lectureId) === lectureId
            );

            id = normalizeId(
              matchingPreparation?._id || matchingPreparation?.id
            );
          }
        }

        if (!id || id === lectureId) {
          if (!silent) {
            toast.error("تم إنشاء المسودة لكن لم يرجع معرّف التحضير الصحيح");
          }
          return false;
        }

        // Persist the id synchronously before React schedules a re-render.
        // This prevents a step-change/resource action/autosave from issuing
        // a second POST /preparation in the small state-update window.
        preparationIdRef.current = id;

        if (mountedRef.current) {
          setPreparationId(id);
          setPreparationStatus(getStatus(created));
        }

        autosaveCreateBlockedRef.current = false;
        return id;
      })();

      createDraftPromiseRef.current = createPromise;

      try {
        return await createPromise;
      } finally {
        createDraftPromiseRef.current = null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- preserve pre-refactor dependency list; weekOf stale closure reported separately
    [form.lecture, preparationId]
  );

  const saveDraft = useCallback(
    async ({ silent = false } = {}) => {
      if (readOnly) {
        return preparationIdRef.current || preparationId || false;
      }

      // Serialize every save operation. React state updates are asynchronous,
      // so relying on `saving` alone can allow two handlers to enter together.
      if (savePromiseRef.current) {
        return savePromiseRef.current;
      }

      const lectureId = normalizeId(form.lecture);

      if (!lectureId) {
        if (!silent) {
          toast.error("اختر الحصة الدراسية أولًا");
        }
        return false;
      }

      const savePromise = (async () => {
        setSaving(true);

        try {
          let id = normalizeId(preparationIdRef.current || preparationId);
          const hadContentChanges = snapshot(form) !== savedSnapshotRef.current;

          if (!id) {
            id = await createDraftRecord({ silent });

            if (!id) {
              return false;
            }
          }

          // Keep the synchronous ref authoritative for all subsequent actions.
          preparationIdRef.current = normalizeId(id);

          // Safety guard: never PATCH /preparation/:lectureId.
          if (normalizeId(id) === lectureId) {
            if (!silent) {
              toast.error("تعذر تحديد معرّف مسودة التحضير — أعد فتح الصفحة");
            }
            return false;
          }

          let lastResponse = null;

          if (hadContentChanges) {
            const payload = makeChangedPayload(form, savedSnapshotRef.current);

            if (Object.keys(payload).length) {
              lastResponse = await editPreparation(payload, id);

              if (!lastResponse?.status) {
                if (!silent) {
                  toast.error(lastResponse?.message || "تعذر حفظ المسودة");
                }
                return false;
              }
            }
          }

          if (attachment && id) {
            const uploadResponse = await addPreparationFiles(id, attachment);

            if (!uploadResponse?.status) {
              if (!silent) {
                toast.error(
                  uploadResponse?.message ||
                    "تم حفظ المسودة لكن تعذر رفع المرفق"
                );
              }
              return false;
            }

            const uploadedFile = attachment;

            setAttachment(null);
            setExistingFiles((current) => [
              ...current,
              {
                name: uploadedFile.name,
                size: uploadedFile.size,
              },
            ]);

            lastResponse = uploadResponse;
          }

          const savedEntity = extractEntity(lastResponse || {});
          const responseStatus = Object.keys(savedEntity).length
            ? getStatus(savedEntity)
            : "draft";

          savedSnapshotRef.current = snapshot(form);
          lastSaveRef.current = new Date();
          setPreparationStatus(responseStatus);

          if (!silent) {
            toast.success("تم حفظ المسودة");
          }

          return id;
        } catch (error) {
          if (!silent) {
            toast.error(error?.response?.data?.message || "تعذر حفظ المسودة");
          }
          return false;
        } finally {
          if (mountedRef.current) {
            setSaving(false);
          }
        }
      })();

      savePromiseRef.current = savePromise;

      try {
        return await savePromise;
      } finally {
        if (savePromiseRef.current === savePromise) {
          savePromiseRef.current = null;
        }
      }
    },
    [attachment, createDraftRecord, form, preparationId, readOnly]
  );

  // Step navigation must never persist data by itself.
  // الحفظ النهائي في بوابة المعلم يعتمد على اكتمال خطوات النموذج،
  // بينما مسار الإدارة يحتفظ بسلوك الإرسال للمراجعة القديم.
  const changeStep = (nextStep) => {
    if (nextStep === step) return;

    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLectureChange = (lectureValue) => {
    setPreparationId("");
    setPreparationStatus("draft");
    updateForm({
      ...EMPTY_FORM,
      lecture: lectureValue,
    });
    setStep(1);
  };

  const handleUnitChange = (unitValue) => {
    objectivePrefillLessonRef.current = "";
    setSuggestedObjectives(false);
    updateForm({ unitId: unitValue, lessonId: "", lessonTitle: "" });
  };

  const addObjective = () => updateForm({ objectives: [...form.objectives, ""] });
  const updateObjective = (index, value) => {
    const next = [...form.objectives];
    next[index] = value;
    updateForm({ objectives: next });
  };
  const deleteObjective = (index) => {
    const next = form.objectives.filter((_, rowIndex) => rowIndex !== index);
    updateForm({ objectives: next.length ? next : [""] });
  };

  const handleLessonSelection = (lessonIdValue) => {
    const nextLessonId = normalizeId(lessonIdValue);
    const selected = lessons.find((item) => normalizeId(item) === nextLessonId);

    if (!selected) {
      updateForm({
        lessonId: "",
        lessonTitle: "",
      });
      setSuggestedObjectives(false);
      return;
    }

    const suggestions = normalizeObjectiveRows(selected?.objectives)
      .map((item) => String(item || "").trim())
      .filter(Boolean);
    const currentObjectives = form.objectives
      .map((item) => String(item || "").trim())
      .filter(Boolean);
    const changingLesson =
      Boolean(form.lessonId) && normalizeId(form.lessonId) !== nextLessonId;

    let objectives = form.objectives;
    let usingSuggestions = false;

    if (currentObjectives.length === 0) {
      objectives = suggestions.length ? suggestions : [""];
      usingSuggestions = suggestions.length > 0;
    } else if (changingLesson) {
      const replace = window.confirm(
        "تم تغيير الدرس. هل تريد استخدام الأهداف المقترحة للدرس الجديد؟\n\nاضغط إلغاء للاحتفاظ بالأهداف الحالية."
      );

      if (replace) {
        objectives = suggestions.length ? suggestions : [""];
        usingSuggestions = suggestions.length > 0;
      }
    }

    objectivePrefillLessonRef.current = nextLessonId;
    setSuggestedObjectives(usingSuggestions);
    updateForm({
      lessonId: nextLessonId,
      lessonTitle: getName(selected),
      objectives,
    });
  };

  const toggleLibraryItem = (id) => {
    const next = new Set(form.digitalContentIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    updateForm({ digitalContentIds: Array.from(next) });
  };

  const saveLibraryItem = async () => {
    if (librarySaving) return;
    setLibrarySaving(true);
    const response = await addLibraryResource({
      ...libraryDraft,
      subjectId: subject.id,
      subjectOfferingId: subject.offeringId,
    });
    setLibrarySaving(false);
    if (!response?.status) {
      toast.error(response?.message || "تعذر إضافة المحتوى");
      return;
    }
    const created = extractEntity(response);
    const id = normalizeId(created);
    if (id) {
      setLibraryItems((current) => [
        created,
        ...current.filter((item) => normalizeId(item) !== id),
      ]);
      updateForm({
        digitalContentIds: Array.from(new Set([...form.digitalContentIds, id])),
      });
    }
    setLibraryDraft({ title: "", link: "", file: null });
    setLibraryDialog(false);
    toast.success("تمت إضافة المحتوى إلى مكتبة المدرسة");
  };

  const refreshResourceState = useCallback(
    async (
      idValue,
      { preserveExistingOnEmpty = false, forceDraft = false } = {}
    ) => {
      const id = normalizeId(idValue);
      if (!id) return false;

      const response = await fetchSinglePreparation(id);

      if (!response?.status) {
        return false;
      }

      const entity = extractEntity(response);
      const hasResourcesField = Array.isArray(entity?.resources);

      if (hasResourcesField) {
        const grouped = groupResources(entity.resources);
        const serverCount = Object.values(grouped).reduce(
          (total, items) => total + items.length,
          0
        );

        /*
         * بعد POST /resources قد يرجع GET /preparation/:id للحظات بدون
         * الـ resource الجديد. لا نمسح العنصر الذي أضفناه من الواجهة في
         * هذه الحالة؛ نثق في POST 201 ونترك الـ refresh التالي يصالح الحالة.
         */
        if (!(preserveExistingOnEmpty && serverCount === 0)) {
          setForm((current) => ({
            ...current,
            ...grouped,
          }));
        }
      }

      setPreparationStatus(forceDraft ? "draft" : getStatus(entity));

      return entity;
    },
    []
  );

  const applyCreatedResource = useCallback(
    (response, groupKey, fallbackPayload = {}) => {
      const created = extractEntity(response);
      const candidate =
        created && typeof created === "object" && !Array.isArray(created)
          ? { ...fallbackPayload, ...created }
          : fallbackPayload;

      const normalized = normalizeAssignmentItems([candidate])[0];

      if (!normalized) return;

      setForm((current) => {
        const currentItems = Array.isArray(current[groupKey])
          ? current[groupKey]
          : [];
        const resourceId = normalizeId(normalized.resourceId || normalized.id);
        const withoutDuplicate = resourceId
          ? currentItems.filter(
              (item) =>
                normalizeId(item?.resourceId || item?.id) !== resourceId
            )
          : currentItems;

        return {
          ...current,
          [groupKey]: [...withoutDuplicate, normalized],
        };
      });
    },
    []
  );

  const ensureDraftForResource = async () => {
    if (preparationId) {
      return preparationId;
    }

    const id = await createDraftRecord({
      silent: false,
    });

    return normalizeId(id);
  };

  const matchesCurrentContext = (item) =>
    matchesPreparationContext(item, {
      subjectOfferingId: subject.offeringId,
      lecture,
    });

  const openAssignment = async (groupKey) => {
    setAssignmentDialog(groupKey);
    setAssignmentEditIndex(null);
    setAssignmentDraft({
      title: "",
      description: "",
      startDate: "",
      endDate: "",
      totalGrade: "",
      link: "",
    });

    if (groupKey === "exams") {
      setExamLoading(true);

      const filters = {
        ...(subject.offeringId
          ? { subjectOfferingId: subject.offeringId }
          : {}),
        ...(getLectureClassId(lecture || {})
          ? { classIds: getLectureClassId(lecture || {}) }
          : {}),
      };

      const response =
        role === "TEACHER"
          ? await fetchTeacherExams(filters)
          : await fetchExams(filters);

      setExamOptions(
        response?.status
          ? extractList(response, ["exams"]).filter(matchesCurrentContext)
          : []
      );
      setExamLoading(false);
    }

    if (groupKey === "activities") {
      setProjectLoading(true);

      const response =
        role === "TEACHER"
          ? await fetchTeacherProjects()
          : await fetchProjects();

      setProjectOptions(
        extractList(response, ["projects"]).filter(matchesCurrentContext)
      );
      setProjectLoading(false);
    }
  };

  const notifyResourceDraft = () => {
    if (preparationStatus !== "pending" && preparationStatus !== "approved") {
      return false;
    }
    setPreparationStatus("draft");
    toast.warning(
      "رجع التحضير مسودة. اضغط «حفظ التحضير» ليظهر للطالبات من جديد."
    );
    return true;
  };

  const addExistingExam = async (exam) => {
    if (resourceSaving) return;

    const id = await ensureDraftForResource();
    if (!id) return;

    setResourceSaving(true);

    const response = await addPreparationResource(id, {
      type: "quiz",
      examId: normalizeId(exam),
    });

    setResourceSaving(false);

    if (!response?.status) {
      toast.error(response?.message || "تعذر ربط الاختبار بالتحضير");
      return;
    }

    const forceDraft = notifyResourceDraft();
    applyCreatedResource(response, "exams", {
      type: "quiz",
      examId: normalizeId(exam),
      title: getName(exam, exam?.examTitle || "اختبار"),
    });
    await refreshResourceState(id, { preserveExistingOnEmpty: true, forceDraft });
    setAssignmentDialog(null);
    toast.success("تمت إضافة الاختبار للتحضير");
  };

  const addExistingProject = async (project) => {
    if (resourceSaving) return;

    const id = await ensureDraftForResource();
    if (!id) return;

    setResourceSaving(true);

    const response = await addPreparationResource(id, {
      type: "activity",
      projectId: normalizeId(project),
    });

    setResourceSaving(false);

    if (!response?.status) {
      toast.error(response?.message || "تعذر ربط النشاط بالتحضير");
      return;
    }

    const forceDraft = notifyResourceDraft();
    applyCreatedResource(response, "activities", {
      type: "activity",
      projectId: normalizeId(project),
      title: getName(project, "نشاط / مشروع"),
    });
    await refreshResourceState(id, { preserveExistingOnEmpty: true, forceDraft });
    setAssignmentDialog(null);
    toast.success("تمت إضافة النشاط للتحضير");
  };

  const editAssignment = (groupKey, index) => {
    const item = form[groupKey]?.[index];
    if (!item) return;

    setAssignmentDialog(groupKey);
    setAssignmentEditIndex(index);
    setAssignmentDraft({
      title: item.title || "",
      description: item.description || "",
      startDate: item.startDate || "",
      endDate: item.endDate || "",
      totalGrade: item.totalGrade ?? "",
      link: item.link || "",
    });
  };

  const addCustomAssignment = async () => {
    const group = ASSIGNMENT_GROUPS.find(
      (item) => item.key === assignmentDialog
    );

    if (!group || resourceSaving) {
      return;
    }

    const title = String(assignmentDraft.title || "").trim();

    if (!title) {
      toast.error("اكتب عنوان التكليف");
      return;
    }

    const type = RESOURCE_TYPE_BY_GROUP[group.key];
    if (
      type === "homework" &&
      !String(assignmentDraft.description || "").trim()
    ) {
      toast.error("اكتب نص الواجب");
      return;
    }

    if (
      assignmentDraft.startDate &&
      assignmentDraft.endDate &&
      assignmentDraft.endDate < assignmentDraft.startDate
    ) {
      toast.error("تاريخ النهاية يجب ألا يسبق البداية");
      return;
    }

    const id = await ensureDraftForResource();
    if (!id) return;

    const payload = {
      type,
      title,
      ...(String(assignmentDraft.description || "").trim()
        ? { description: String(assignmentDraft.description).trim() }
        : {}),
      ...(assignmentDraft.startDate
        ? { startAt: dateOnlyToIso(assignmentDraft.startDate) }
        : {}),
      ...(assignmentDraft.endDate
        ? { dueAt: dateOnlyToIso(assignmentDraft.endDate, true) }
        : {}),
      ...(String(assignmentDraft.totalGrade ?? "").trim() !== ""
        ? { totalGrade: Number(assignmentDraft.totalGrade) }
        : {}),
      ...(String(assignmentDraft.link || "").trim()
        ? { link: String(assignmentDraft.link).trim() }
        : {}),
    };

    const oldItem = Number.isInteger(assignmentEditIndex)
      ? form[group.key]?.[assignmentEditIndex]
      : null;

    setResourceSaving(true);

    const createResponse = await addPreparationResource(id, payload);

    if (!createResponse?.status) {
      setResourceSaving(false);
      toast.error(createResponse?.message || "تعذر إضافة التكليف");
      return;
    }

    const forceDraft = notifyResourceDraft();
    // POST نجح بالفعل؛ اعرض التكليف فورًا بدل انتظار GET detail.
    applyCreatedResource(createResponse, group.key, payload);

    if (oldItem?.resourceId) {
      const deleteResponse = await deletePreparationResource(
        id,
        oldItem.resourceId
      );

      if (!deleteResponse?.status) {
        setResourceSaving(false);
        await refreshResourceState(id, { forceDraft });
        toast.warning(
          "تم إنشاء النسخة الجديدة، لكن تعذر حذف التكليف القديم"
        );
        setAssignmentDialog(null);
        setAssignmentEditIndex(null);
        return;
      }
    }

    setResourceSaving(false);
    await refreshResourceState(id, { preserveExistingOnEmpty: true, forceDraft });
    setAssignmentDialog(null);
    setAssignmentEditIndex(null);
    toast.success(oldItem ? "تم استبدال التكليف" : "تمت إضافة التكليف");
  };

  const removeAssignment = async (groupKey, index) => {
    const item = form[groupKey]?.[index];
    const resourceId = normalizeId(item?.resourceId || item?._id);

    if (!resourceId) {
      return;
    }

    if (resourceSaving) return;

    setResourceSaving(true);

    const response = await deletePreparationResource(preparationId, resourceId);

    setResourceSaving(false);

    if (!response?.status) {
      toast.error(response?.message || "تعذر حذف التكليف");
      return;
    }

    const forceDraft = notifyResourceDraft();
    await refreshResourceState(preparationId, { forceDraft });
    toast.success("تم حذف التكليف");
  };

  const jumpToError = (error) => {
    setStep(error.step);
    window.setTimeout(() => {
      document
        .getElementById(error.target)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handleSubmitForReview = async () => {
    const errors = validatePreparationForm(form);
    setValidationErrors(errors);
    if (errors.length) {
      jumpToError(errors[0]);
      return;
    }

    setSubmitting(true);
    try {
      let id = preparationId;
      if (dirty || !id) {
        const savedId = await saveDraft({ silent: true });
        if (!savedId) return;
        id = normalizeId(savedId) || preparationId || id;
      }

      if (!id) {
        toast.error("تعذر تحديد التحضير بعد الحفظ");
        return;
      }

      setPreparationId(id);
      savedSnapshotRef.current = snapshot(form);
      setValidationErrors([]);
      clearDraftCache(form.lecture);

      /*
       * «حفظ التحضير» يُنهي التحضير فعلًا، لا يحفظه مسودة.
       *
       * كانت بوابة المعلم تخرج من هنا قبل استدعاء submitPreparation، فتقول
       * «تم حفظ التحضير» ويبقى reviewStatus على draft — والطالب لا يرى إلا
       * pending أو approved، فكان يفتح الدرس فيجد «التحضير غير موجود» مهما
       * حفظت المعلمة. وزرّ «حفظ كمسودة» موجود بجانبه لمن أرادت المسودة.
       */
      const response = await submitPreparation(id);
      if (!response?.status) {
        toast.error(response?.message || "تعذر تأكيد اكتمال التحضير");
        return;
      }
      setPreparationStatus("pending");

      if (teacherPortal) {
        toast.success("تم حفظ التحضير وأصبح ظاهرًا للطالبات");
        navigate(
          `/teacher/preparations/${id}?returnTo=${encodeURIComponent(safeReturnTo)}`,
          { replace: true }
        );
        return;
      }

      toast.success("تم اكتمال التحضير");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprovePreparation = async () => {
    const id = normalizeId(preparationIdRef.current || preparationId);
    if (!id || reviewing) return;

    setReviewing(true);
    try {
      const response = await reviewPreparation(id, {
        reviewStatus: "approved",
      });

      if (!response?.status) {
        toast.error(response?.message || "تعذر اعتماد التحضير");
        return;
      }

      const reviewedEntity = extractEntity(response);
      setPreparationStatus("approved");
      setPreparationRecord((current) => ({
        ...(current || {}),
        ...(reviewedEntity || {}),
        reviewStatus: "approved",
      }));
      setReviewNote("");
      toast.success("تم اعتماد التحضير");
    } finally {
      setReviewing(false);
    }
  };

  const handleRequestRevision = async () => {
    const id = normalizeId(preparationIdRef.current || preparationId);
    if (!id || reviewing) return;

    setReviewing(true);
    try {
      const response = await reviewPreparation(id, {
        reviewStatus: "needs_revision",
        reviewNote: reviewDraft,
      });

      if (!response?.status) {
        toast.error(response?.message || "تعذر طلب التعديل");
        return;
      }

      const reviewedEntity = extractEntity(response);
      setPreparationStatus("needs_revision");
      setPreparationRecord((current) => ({
        ...(current || {}),
        ...(reviewedEntity || {}),
        reviewStatus: "needs_revision",
        reviewNote: reviewDraft.trim(),
      }));
      setReviewNote(reviewDraft.trim());
      setReviewDialog(false);
      setReviewDraft("");
      toast.success("تم إرسال التحضير للمعلم للتعديل");
    } finally {
      setReviewing(false);
    }
  };

  const handleAttachment = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_SIZE) {
      toast.error("حجم المرفق يجب ألا يتجاوز 20 ميجابايت");
      return;
    }
    setAttachment(file);
  };

  const openRevisionDialog = () => {
    setReviewDraft("");
    setReviewDialog(true);
  };

  const closeAssignmentDialog = () => {
    if (resourceSaving) return;
    setAssignmentDialog(null);
    setAssignmentEditIndex(null);
  };

  const selectedLibraryItems = libraryItems.filter((item) =>
    form.digitalContentIds.includes(normalizeId(item))
  );
  const filteredLibraryItems = libraryItems.filter((item) =>
    getName(item).toLowerCase().includes(librarySearch.trim().toLowerCase())
  );
  const statusMeta = teacherPortal
    ? teacherPreparationComplete
      ? { label: "تم التحضير", tone: "success" }
      : { label: "مسودة", tone: "warning" }
    : STATUS_META[preparationStatus] || STATUS_META.draft;

  return {
    role,
    teacherPortal,
    preparationPermissions,
    currentWeek,
    weekOf,
    setWeekOf,
    loading,
    saving,
    submitting,
    preparationId,
    preparationStatus,
    preparationRecord,
    reviewNote,
    reviewDialog,
    setReviewDialog,
    reviewDraft,
    setReviewDraft,
    reviewing,
    deletingPreparation,
    form,
    updateForm,
    step,
    changeStep,
    lectures,
    lecture,
    subject,
    grade,
    units,
    lessons,
    curriculumLoading,
    curriculumMessage,
    referenceLists,
    libraryItems,
    librarySearch,
    setLibrarySearch,
    libraryLoading,
    libraryDialog,
    setLibraryDialog,
    libraryDraft,
    setLibraryDraft,
    librarySaving,
    assignmentDialog,
    assignmentEditIndex,
    assignmentDraft,
    setAssignmentDraft,
    examOptions,
    examLoading,
    projectOptions,
    projectLoading,
    resourceSaving,
    attachment,
    existingFiles,
    validationErrors,
    suggestedObjectives,
    hasSavedOnce: Boolean(lastSaveRef.current),
    teacherPreparationComplete,
    readOnly,
    editable,
    canPickLecture,
    canReview,
    selectedLibraryItems,
    filteredLibraryItems,
    statusMeta,
    goBack,
    navigateAway,
    editCurrentPreparation,
    deleteCurrentPreparation,
    saveDraft,
    handleLectureChange,
    handleUnitChange,
    handleLessonSelection,
    addObjective,
    updateObjective,
    deleteObjective,
    toggleLibraryItem,
    saveLibraryItem,
    openAssignment,
    addExistingExam,
    addExistingProject,
    editAssignment,
    addCustomAssignment,
    removeAssignment,
    closeAssignmentDialog,
    jumpToError,
    handleSubmitForReview,
    handleApprovePreparation,
    handleRequestRevision,
    openRevisionDialog,
    handleAttachment,
  };
};
