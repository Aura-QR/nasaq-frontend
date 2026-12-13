import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  CloseRounded,
  EditNoteRounded,
  EventNoteRounded,
  SaveRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";
import Select from "@/components/Select/Select";
import Loading from "@/components/Loading";

import Days from "@/utils/constants/Days";
import Slots from "@/utils/constants/Slots";

import { fetchClassesList, fetchSingleClass } from "@/APIs/school/classes";
import { fetchSingleTeacher, fetchTeachersList } from "@/APIs/users/teachers";
import {
  addLecture,
  editLecture,
  fetchSingleLecture,
  fetchSubjectOfferings,
  fetchTeacherAssignments,
  fetchTermsByAcademicYear,
} from "@/APIs/school/lectures";

import {
  FORM_CARD_SX,
  buildLectureSubmitPayload,
  extractInitialLectureFields,
  extractList,
  getAcademicYearId,
  getAssignmentOfferingId,
  getAssignmentTeacher,
  getBackendTeacherSubjectIds,
  getGradeLevelId,
  getId,
  getLectureOffering,
  getLectureTeacher,
  getLocalTeacherSubjectIds,
  getOfferingSubjectId,
  getOfferingTermId,
  isLecturePayloadComplete,
  mapClass,
  mapOffering,
  mapTeacher,
  mapTerm,
  pickDefaultTerm,
  uniqueById,
  unwrapData,
} from "./lectureForm.logic";

const SectionHeading = ({ isEdit }) => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={1}
    sx={{
      pb: 1.25,
      mb: 1.5,
      borderBottom: "1px solid rgba(36,74,112,0.07)",
    }}
  >
    <Box
      sx={{
        width: 40,
        height: 40,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        color: "var(--color-gold-dark)",
        backgroundColor: "var(--color-gold-soft)",
        border: "1px solid rgba(211,164,79,0.22)",
        borderRadius: "12px",
      }}
    >
      {isEdit ? <EditNoteRounded /> : <EventNoteRounded />}
    </Box>

    <Box>
      <Typography
        sx={{
          color: "var(--color-navy-deep)",
          fontSize: "16px",
          fontWeight: 800,
        }}
      >
        {isEdit ? "بيانات الحصة" : "تفاصيل الحصة"}
      </Typography>

      <Typography
        sx={{
          mt: 0.2,
          color: "var(--color-muted)",
          fontSize: "10px",
        }}
      >
        {isEdit
          ? "راجع الفصل والترم والمادة المفعلة والمعلم المسؤول."
          : "اختر الفصل والترم، ثم المادة المفعلة، ويمكن اختيار المعلم إن كان مسندًا إليها."}
      </Typography>
    </Box>
  </Stack>
);

const LectureForm = ({ mode = "create" }) => {
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm();

  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const queryClassId = !isEdit ? searchParams.get("classId") || "" : "";
  const queryTeacherId = !isEdit ? searchParams.get("teacherId") || "" : "";
  const queryDay = !isEdit ? searchParams.get("day") || "" : "";
  const querySlot = !isEdit ? searchParams.get("slot") || "" : "";
  const queryTermId = !isEdit ? searchParams.get("termId") || "" : "";

  const isComingFromTeacher =
    isEdit && searchParams.get("isComingFromTeacher") === "true";
  const isComingFromClass =
    isEdit && searchParams.get("isComingFromClass") === "true";

  const [pageLoading, setPageLoading] = useState(isEdit);
  const [setupLoading, setSetupLoading] = useState(!isEdit);
  const [saving, setSaving] = useState(false);

  const [lectureData, setLectureData] = useState(null);
  const [classes, setClasses] = useState([]);
  const [classDetails, setClassDetails] = useState(null);
  const [terms, setTerms] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [selectedClassId, setSelectedClassId] = useState(queryClassId);
  const [selectedTermId, setSelectedTermId] = useState(queryTermId);
  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState(queryTeacherId);
  const [selectedDay, setSelectedDay] = useState(queryDay);
  const [selectedSlot, setSelectedSlot] = useState(querySlot);
  const [teacherSubjectIds, setTeacherSubjectIds] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isEdit) return;

    setValue("dayOfWeek", queryDay);
    setValue("slot", querySlot);

    if (queryClassId) setValue("classId", queryClassId);
    if (queryTeacherId) setValue("teacherId", queryTeacherId);
    if (queryTermId) setValue("termId", queryTermId);
  }, [
    isEdit,
    queryClassId,
    queryDay,
    querySlot,
    queryTeacherId,
    queryTermId,
    setValue,
  ]);

  useEffect(() => {
    let mounted = true;

    const loadInitial = async () => {
      if (isEdit) {
        setPageLoading(true);
        setMessage("");

        const [lectureResponse, classesResponse] = await Promise.all([
          fetchSingleLecture(id, { force: true }),
          fetchClassesList({ force: true }),
        ]);

        if (!mounted) return;

        if (lectureResponse?.status === false) {
          toast.error(lectureResponse?.message || "تعذر تحميل بيانات الحصة");
          setPageLoading(false);
          return;
        }

        const lecture = unwrapData(lectureResponse);

        if (!lecture || typeof lecture !== "object") {
          toast.error("تعذر تحميل بيانات الحصة");
          setPageLoading(false);
          return;
        }

        const initial = extractInitialLectureFields(lecture);

        setLectureData(lecture);
        setSelectedClassId(initial.classId);
        setSelectedOfferingId(initial.subjectOfferingId);
        setSelectedTermId(initial.termId);
        setSelectedTeacherId(initial.teacherId);
        setSelectedDay(initial.dayOfWeek);
        setSelectedSlot(initial.slot);

        reset({
          classId: initial.classId,
          subjectOfferingId: initial.subjectOfferingId,
          termId: initial.termId,
          teacherId: initial.teacherId,
          dayOfWeek: initial.dayOfWeek,
          slot: initial.slot,
        });

        if (classesResponse?.status === false) {
          setClasses(
            initial.lectureClass ? [mapClass(initial.lectureClass)] : []
          );
          setMessage(classesResponse?.message || "تعذر تحميل الفصول");
        } else {
          const rows = extractList(classesResponse);
          const withCurrent = initial.lectureClass
            ? uniqueById([initial.lectureClass, ...rows])
            : rows;

          setClasses(withCurrent.map(mapClass).filter((item) => item.id));
        }

        if (initial.teacherId) {
          if (
            initial.lectureTeacher &&
            typeof initial.lectureTeacher === "object"
          ) {
            setTeachers([mapTeacher(initial.lectureTeacher)]);
          } else {
            const teacherResponse = await fetchSingleTeacher(initial.teacherId);
            if (!mounted) return;
            const teacher = unwrapData(teacherResponse);
            if (teacher) setTeachers([mapTeacher(teacher)]);
          }
        }

        setPageLoading(false);
        return;
      }

      setSetupLoading(true);

      const classesResponse = await fetchClassesList();
      if (!mounted) return;

      if (classesResponse?.status === false) {
        setClasses([]);
        setMessage(classesResponse?.message || "تعذر تحميل الفصول");
      } else {
        setClasses(
          extractList(classesResponse)
            .map(mapClass)
            .filter((item) => item.id)
        );
      }

      if (queryTeacherId) {
        const teacherResponse = await fetchSingleTeacher(queryTeacherId);
        if (!mounted) return;

        const teacher = unwrapData(teacherResponse);
        const ids = Array.from(
          new Set([
            ...getBackendTeacherSubjectIds(teacher),
            ...getLocalTeacherSubjectIds(queryTeacherId),
          ])
        );

        setTeacherSubjectIds(ids);
        if (teacher) setTeachers([mapTeacher(teacher)]);
      }

      setSetupLoading(false);
    };

    loadInitial();

    return () => {
      mounted = false;
    };
  }, [id, isEdit, queryTeacherId, reset]);

  useEffect(() => {
    if (!isEdit) return undefined;

    let mounted = true;

    const loadClassSetupEdit = async () => {
      if (!selectedClassId || !lectureData) return;

      setSetupLoading(true);
      const classResponse = await fetchSingleClass(selectedClassId, {
        force: true,
      });
      if (!mounted) return;

      if (classResponse?.status === false) {
        setClassDetails(null);
        setTerms([]);
        setMessage(classResponse?.message || "تعذر تحميل بيانات الفصل");
        setSetupLoading(false);
        return;
      }

      const details = unwrapData(classResponse);
      const academicYearId = getAcademicYearId(details);
      const gradeLevelId = getGradeLevelId(details);

      setClassDetails(details);

      if (!academicYearId || !gradeLevelId) {
        setTerms([]);
        setMessage("بيانات الفصل لا تحتوي على السنة الدراسية أو الصف الدراسي");
        setSetupLoading(false);
        return;
      }

      const termsResponse = await fetchTermsByAcademicYear(academicYearId, {
        force: true,
      });
      if (!mounted) return;

      if (termsResponse?.status === false) {
        setTerms([]);
        setMessage(termsResponse?.message || "تعذر تحميل الترم");
        setSetupLoading(false);
        return;
      }

      const mappedTerms = extractList(termsResponse)
        .map(mapTerm)
        .filter((item) => item.id)
        .sort((a, b) => a.order - b.order);

      const lectureTerm =
        lectureData?.termId ||
        lectureData?.term ||
        getLectureOffering(lectureData)?.termId ||
        getLectureOffering(lectureData)?.term;

      const currentTermOption = lectureTerm ? mapTerm(lectureTerm) : null;
      const nextTerms = currentTermOption?.id
        ? uniqueById([currentTermOption, ...mappedTerms])
        : mappedTerms;

      setTerms(nextTerms);

      const selectedStillValid = nextTerms.some(
        (item) => item.id === selectedTermId
      );
      const defaultTerm = pickDefaultTerm(nextTerms);
      const nextTermId = selectedStillValid
        ? selectedTermId
        : defaultTerm?.id || "";

      setSelectedTermId(nextTermId);
      setValue("termId", nextTermId, { shouldValidate: true });
      setMessage(nextTermId ? "" : "لا توجد فصول دراسية مرتبطة بهذه السنة");
      setSetupLoading(false);
    };

    loadClassSetupEdit();

    return () => {
      mounted = false;
    };
  }, [isEdit, selectedClassId, lectureData, selectedTermId, setValue]);

  useEffect(() => {
    if (isEdit) return undefined;

    let mounted = true;

    const loadClassSetupCreate = async () => {
      setClassDetails(null);
      setTerms([]);
      setOfferings([]);
      setSelectedTermId(queryTermId);
      setSelectedOfferingId("");
      setValue("termId", queryTermId || "");
      setValue("subjectOfferingId", "");

      if (!selectedClassId) {
        setMessage("");
        return;
      }

      setSetupLoading(true);
      const classResponse = await fetchSingleClass(selectedClassId);
      if (!mounted) return;

      if (classResponse?.status === false) {
        setMessage(classResponse?.message || "تعذر تحميل بيانات الفصل");
        setSetupLoading(false);
        return;
      }

      const details = unwrapData(classResponse);
      const academicYearId = getAcademicYearId(details);
      const gradeLevelId = getGradeLevelId(details);

      setClassDetails(details);

      if (!academicYearId || !gradeLevelId) {
        setMessage("بيانات الفصل لا تحتوي على السنة الدراسية أو الصف الدراسي");
        setSetupLoading(false);
        return;
      }

      const termsResponse = await fetchTermsByAcademicYear(academicYearId);
      if (!mounted) return;

      if (termsResponse?.status === false) {
        setMessage(termsResponse?.message || "تعذر تحميل الترم");
        setSetupLoading(false);
        return;
      }

      const mappedTerms = extractList(termsResponse)
        .map(mapTerm)
        .filter((item) => item.id)
        .sort((a, b) => a.order - b.order);

      setTerms(mappedTerms);

      const defaultTerm = pickDefaultTerm(mappedTerms, queryTermId);
      if (defaultTerm) {
        setSelectedTermId(defaultTerm.id);
        setValue("termId", defaultTerm.id, { shouldValidate: true });
        setMessage("");
      } else {
        setMessage("لا توجد فصول دراسية مرتبطة بهذه السنة");
      }

      setSetupLoading(false);
    };

    loadClassSetupCreate();

    return () => {
      mounted = false;
    };
  }, [isEdit, selectedClassId, queryTermId, setValue]);

  useEffect(() => {
    if (!isEdit) return undefined;

    let mounted = true;

    const loadOfferingsEdit = async () => {
      const gradeLevelId = getGradeLevelId(classDetails);

      if (!lectureData || !gradeLevelId || !selectedTermId) {
        setOfferings([]);
        return;
      }

      setSetupLoading(true);
      const teacherId = isComingFromTeacher ? selectedTeacherId : "";

      const [offeringsResponse, assignmentsResponse] = await Promise.all([
        fetchSubjectOfferings(
          { gradeLevelId, termId: selectedTermId },
          { force: true }
        ),
        fetchTeacherAssignments(teacherId ? { teacherId } : {}, {
          force: true,
        }),
      ]);

      if (!mounted) return;

      if (offeringsResponse?.status === false) {
        setOfferings([]);
        setMessage(offeringsResponse?.message || "تعذر تحميل المواد المفعلة");
        setSetupLoading(false);
        return;
      }

      const rawOfferings = extractList(offeringsResponse).filter((item) => {
        const offeringGradeId = getGradeLevelId(item);
        const offeringTermId = getOfferingTermId(item);
        const gradeMatches =
          !offeringGradeId || offeringGradeId === gradeLevelId;
        const termMatches =
          !offeringTermId || offeringTermId === selectedTermId;
        return gradeMatches && termMatches;
      });

      const currentOffering = getLectureOffering(lectureData);
      const currentOfferingMatches =
        currentOffering &&
        getId(currentOffering) &&
        (!getOfferingTermId(currentOffering) ||
          getOfferingTermId(currentOffering) === selectedTermId) &&
        (!getGradeLevelId(currentOffering) ||
          getGradeLevelId(currentOffering) === gradeLevelId);

      const offeringsWithCurrent = currentOfferingMatches
        ? uniqueById([currentOffering, ...rawOfferings])
        : rawOfferings;

      const assignments =
        assignmentsResponse?.status === false
          ? []
          : extractList(assignmentsResponse);

      let filtered = offeringsWithCurrent;

      if (teacherId) {
        const teacherAssignments = assignments.filter(
          (item) => getId(getAssignmentTeacher(item)) === teacherId
        );
        const assignedOfferingIds = new Set(
          teacherAssignments.map(getAssignmentOfferingId).filter(Boolean)
        );
        filtered = offeringsWithCurrent.filter(
          (item) =>
            assignedOfferingIds.has(getId(item)) ||
            getId(item) === selectedOfferingId
        );
      }

      const mapped = uniqueById(filtered)
        .map(mapOffering)
        .filter((item) => item.id);

      setOfferings(mapped);

      const selectedStillValid = mapped.some(
        (item) => item.id === selectedOfferingId
      );
      const nextOfferingId = selectedStillValid ? selectedOfferingId : "";

      setSelectedOfferingId(nextOfferingId);
      setValue("subjectOfferingId", nextOfferingId, { shouldValidate: true });
      setMessage(
        mapped.length > 0
          ? ""
          : teacherId
            ? "لا توجد مادة مسندة لهذا المعلم داخل الصف والترم المختارين"
            : "لا توجد مواد مفعلة لهذا الصف داخل الترم المختار"
      );
      setSetupLoading(false);
    };

    loadOfferingsEdit();

    return () => {
      mounted = false;
    };
  }, [
    isEdit,
    lectureData,
    classDetails,
    selectedTermId,
    selectedOfferingId,
    selectedTeacherId,
    isComingFromTeacher,
    setValue,
  ]);

  useEffect(() => {
    if (isEdit) return undefined;

    let mounted = true;

    const loadOfferingsCreate = async () => {
      setOfferings([]);
      setSelectedOfferingId("");
      setValue("subjectOfferingId", "");

      const gradeLevelId = getGradeLevelId(classDetails);
      if (!gradeLevelId || !selectedTermId) return;

      setSetupLoading(true);

      const [offeringsResponse, assignmentsResponse] = await Promise.all([
        fetchSubjectOfferings({ gradeLevelId, termId: selectedTermId }),
        fetchTeacherAssignments({
          ...(queryTeacherId ? { teacherId: queryTeacherId } : {}),
          ...(selectedClassId ? { classId: selectedClassId } : {}),
        }),
      ]);

      if (!mounted) return;

      if (offeringsResponse?.status === false) {
        setMessage(offeringsResponse?.message || "تعذر تحميل المواد المفعلة");
        setSetupLoading(false);
        return;
      }

      const rawOfferings = extractList(offeringsResponse).filter(
        (item) => getGradeLevelId(item) === gradeLevelId
      );

      const assignments =
        assignmentsResponse?.status === false
          ? []
          : extractList(assignmentsResponse);

      const teacherAssignments = queryTeacherId
        ? assignments.filter(
            (item) => getId(getAssignmentTeacher(item)) === queryTeacherId
          )
        : assignments;

      const assignedOfferingIds = new Set(
        teacherAssignments.map(getAssignmentOfferingId).filter(Boolean)
      );

      let filtered = rawOfferings;

      if (queryTeacherId && assignedOfferingIds.size > 0) {
        filtered = rawOfferings.filter((item) =>
          assignedOfferingIds.has(getId(item))
        );
      } else if (queryTeacherId && teacherSubjectIds.length > 0) {
        const subjectSet = new Set(teacherSubjectIds);
        filtered = rawOfferings.filter((item) =>
          subjectSet.has(getOfferingSubjectId(item))
        );
      }

      const mapped = filtered.map(mapOffering).filter((item) => item.id);
      setOfferings(mapped);
      setMessage(
        mapped.length > 0
          ? ""
          : queryTeacherId
            ? "لا توجد مادة مسندة لهذا المعلم داخل الصف والترم المختارين"
            : "لا توجد مواد مفعلة لهذا الصف داخل الترم المختار"
      );
      setSetupLoading(false);
    };

    loadOfferingsCreate();

    return () => {
      mounted = false;
    };
  }, [
    isEdit,
    classDetails,
    selectedTermId,
    selectedClassId,
    queryTeacherId,
    teacherSubjectIds,
    setValue,
  ]);

  useEffect(() => {
    if (!isEdit) return undefined;

    let mounted = true;

    const loadTeachersEdit = async () => {
      if (!lectureData) return;

      if (isComingFromTeacher) {
        if (!selectedTeacherId) {
          setTeachers([]);
          return;
        }

        const currentTeacher = getLectureTeacher(lectureData);
        if (
          currentTeacher &&
          typeof currentTeacher === "object" &&
          getId(currentTeacher) === selectedTeacherId
        ) {
          setTeachers([mapTeacher(currentTeacher)]);
          setValue("teacherId", selectedTeacherId);
          return;
        }

        const response = await fetchSingleTeacher(selectedTeacherId);
        if (!mounted) return;
        const teacher = unwrapData(response);
        setTeachers(teacher ? [mapTeacher(teacher)] : []);
        setValue("teacherId", selectedTeacherId);
        return;
      }

      if (!selectedOfferingId) {
        setTeachers([]);
        setSelectedTeacherId("");
        setValue("teacherId", "");
        return;
      }

      setSetupLoading(true);
      const response = await fetchTeacherAssignments(
        { subjectOfferingId: selectedOfferingId },
        { force: true }
      );
      if (!mounted) return;

      if (response?.status === false) {
        setTeachers([]);
        setMessage(response?.message || "تعذر تحميل المعلمين");
        setSetupLoading(false);
        return;
      }

      const rows = extractList(response).filter(
        (item) => getAssignmentOfferingId(item) === selectedOfferingId
      );
      const teacherValues = rows.map(getAssignmentTeacher).filter(Boolean);
      const currentTeacher = getLectureTeacher(lectureData);

      if (teacherValues.length === 0) {
        const fallbackResponse = await fetchTeachersList();
        if (!mounted) return;
        if (fallbackResponse?.status === false) {
          setMessage(fallbackResponse?.message || "تعذر تحميل قائمة المعلمين");
          setSetupLoading(false);
          return;
        }
        teacherValues.push(...extractList(fallbackResponse));
        setMessage(
          "لا يوجد معلم مسند لهذه المادة، ويمكنك اختيار أي معلم أو حفظ الحصة بدون معلم."
        );
      }

      // Always preserve the current teacher, even if no longer assigned.
      if (currentTeacher && getId(currentTeacher)) {
        teacherValues.unshift(currentTeacher);
      }

      const teacherObjects = [];
      for (const teacherValue of uniqueById(teacherValues)) {
        if (teacherValue && typeof teacherValue === "object") {
          teacherObjects.push(teacherValue);
          continue;
        }

        const teacherId = getId(teacherValue);
        if (!teacherId) continue;

        const teacherResponse = await fetchSingleTeacher(teacherId);
        if (!mounted) return;
        const teacher = unwrapData(teacherResponse);
        if (teacher) teacherObjects.push(teacher);
      }

      const mappedTeachers = uniqueById(teacherObjects)
        .map(mapTeacher)
        .filter((item) => item.id);

      setTeachers(mappedTeachers);

      const selectedStillValid = mappedTeachers.some(
        (item) => item.id === selectedTeacherId
      );
      const nextTeacherId = selectedStillValid ? selectedTeacherId : "";

      setSelectedTeacherId(nextTeacherId);
      setValue("teacherId", nextTeacherId, { shouldValidate: true });
      setSetupLoading(false);
    };

    loadTeachersEdit();

    return () => {
      mounted = false;
    };
  }, [
    isEdit,
    lectureData,
    selectedOfferingId,
    selectedTeacherId,
    isComingFromTeacher,
    setValue,
  ]);

  useEffect(() => {
    if (isEdit) return undefined;

    let mounted = true;

    const loadTeachersCreate = async () => {
      if (queryTeacherId) return;

      setTeachers([]);
      setSelectedTeacherId("");
      setValue("teacherId", "");

      if (!selectedOfferingId) return;

      const response = await fetchTeacherAssignments({
        subjectOfferingId: selectedOfferingId,
        ...(selectedClassId ? { classId: selectedClassId } : {}),
      });
      if (!mounted) return;

      if (response?.status === false) {
        setMessage(response?.message || "تعذر تحميل المعلمين");
        return;
      }

      const rows = extractList(response);
      const mappedTeachers = rows
        .filter((item) => getAssignmentOfferingId(item) === selectedOfferingId)
        .map(getAssignmentTeacher)
        .filter((teacher) => teacher && typeof teacher === "object")
        .map(mapTeacher)
        .filter((teacher) => teacher.id);

      if (mappedTeachers.length === 0) {
        const fallbackResponse = await fetchTeachersList();
        if (!mounted) return;
        if (fallbackResponse?.status === false) {
          setMessage(fallbackResponse?.message || "تعذر تحميل قائمة المعلمين");
          setTeachers([]);
          return;
        }
        setTeachers(
          extractList(fallbackResponse)
            .map(mapTeacher)
            .filter((teacher) => teacher.id)
        );
        setMessage(
          "لا يوجد معلم مسند لهذه المادة، ويمكنك اختيار أي معلم أو حفظ الحصة بدون معلم."
        );
      } else {
        setTeachers(mappedTeachers);
      }
    };

    loadTeachersCreate();

    return () => {
      mounted = false;
    };
  }, [isEdit, queryTeacherId, selectedOfferingId, selectedClassId, setValue]);

  const classOptions = useMemo(() => classes, [classes]);
  const termOptions = useMemo(() => terms, [terms]);
  const offeringOptions = useMemo(() => offerings, [offerings]);
  const teacherOptions = useMemo(() => teachers, [teachers]);

  const updateValue = (name, value) => {
    setValue(name, value || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSubmit = async (formData) => {
    const payload = buildLectureSubmitPayload(formData, {
      fallbackClassId: selectedClassId,
      fallbackOfferingId: selectedOfferingId,
      fallbackTermId: selectedTermId,
      fallbackDay: isEdit ? selectedDay : queryDay,
      fallbackSlot: isEdit ? selectedSlot : querySlot,
    });

    if (!isLecturePayloadComplete(payload)) {
      toast.error("يرجى إكمال بيانات الحصة المطلوبة");
      return;
    }

    setSaving(true);

    if (isEdit) {
      try {
        const response = await editLecture(payload, id);

        if (response?.status === false) {
          toast.error(response?.message || "تعذر تعديل الحصة");
          return;
        }

        toast.success("تم تعديل بيانات الحصة بنجاح");
        navigate(-1);
      } catch (error) {
        toast.error(error?.response?.data?.message || "تعذر تعديل الحصة");
      } finally {
        setSaving(false);
      }
      return;
    }

    const response = await addLecture(payload);
    if (response?.status === false) {
      toast.error(response?.message || "تعذر إضافة الحصة");
      setSaving(false);
      return;
    }

    toast.success("تمت إضافة الحصة بنجاح");
    navigate(-1);
  };

  if (isEdit && (pageLoading || !lectureData)) {
    return <Loading />;
  }

  return (
    <Container>
      <Box
        component="form"
        noValidate
        dir="rtl"
        onSubmit={handleSubmit(onSubmit)}
        sx={{ pb: 3 }}
      >
        <Paper
          elevation={0}
          sx={{
            px: { xs: 1.25, md: 1.6 },
            py: 1.05,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "16px",
            backgroundColor: "rgba(255,252,247,0.9)",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            gap={1}
          >
            <Back title={isEdit ? "تعديل الحصة" : "إضافة حصة دراسية"} />

            <Typography
              sx={{
                color: "var(--color-muted)",
                fontSize: "10px",
              }}
            >
              {isEdit
                ? "عدّل بيانات الحصة واحفظ التغييرات."
                : "الحصة ترتبط بترم ومادة مفعلة داخل الصف."}
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={FORM_CARD_SX}>
          <SectionHeading isEdit={isEdit} />

          {message && (
            <Alert
              severity={message.includes("تعذر") ? "error" : "info"}
              sx={{
                mb: 1.5,
                borderRadius: "12px",
                fontSize: "10px",
              }}
            >
              {message}
            </Alert>
          )}

          <Grid container spacing={{ xs: 1.5, md: 2 }}>
            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={isEdit ? `day-${selectedDay}` : undefined}
                register={register}
                registerName="dayOfWeek"
                error={errors.dayOfWeek?.message}
                label="اليوم"
                required
                data={Days}
                name="day"
                defaultValue={isEdit ? selectedDay : queryDay}
                disabled={
                  isEdit
                    ? isComingFromClass || isComingFromTeacher
                    : Boolean(queryDay)
                }
                onChange={
                  isEdit
                    ? (value) => {
                        setSelectedDay(value || "");
                        updateValue("dayOfWeek", value);
                      }
                    : undefined
                }
              />
            </Grid>

            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={isEdit ? `slot-${selectedSlot}` : undefined}
                register={register}
                registerName="slot"
                error={errors.slot?.message}
                label="الحصة"
                required
                data={Slots}
                name="name"
                defaultValue={isEdit ? selectedSlot : querySlot}
                disabled={
                  isEdit
                    ? isComingFromClass || isComingFromTeacher
                    : Boolean(querySlot)
                }
                onChange={
                  isEdit
                    ? (value) => {
                        setSelectedSlot(value || "");
                        updateValue("slot", value);
                      }
                    : undefined
                }
              />
            </Grid>

            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={
                  isEdit
                    ? `class-${selectedClassId}-${classOptions.length}`
                    : undefined
                }
                register={register}
                registerName="classId"
                error={errors.classId?.message}
                label="الفصل"
                required
                data={classOptions}
                name="name"
                defaultValue={selectedClassId}
                disabled={
                  setupLoading ||
                  (isEdit ? isComingFromClass : Boolean(queryClassId))
                }
                onChange={(value) => {
                  const nextValue = value || "";
                  setSelectedClassId(nextValue);
                  if (isEdit) {
                    setSelectedOfferingId("");
                    setOfferings([]);
                    updateValue("classId", nextValue);
                    updateValue("subjectOfferingId", "");
                    if (!isComingFromTeacher) {
                      setSelectedTeacherId("");
                      setTeachers([]);
                      updateValue("teacherId", "");
                    }
                  } else {
                    updateValue("classId", value);
                  }
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={
                  isEdit
                    ? `term-${selectedTermId}-${termOptions.length}`
                    : `term-${selectedClassId}-${selectedTermId}`
                }
                register={register}
                registerName="termId"
                error={errors.termId?.message}
                label="الترم"
                required
                data={termOptions}
                name="name"
                defaultValue={selectedTermId}
                disabled={
                  setupLoading ||
                  !selectedClassId ||
                  termOptions.length === 0 ||
                  (!isEdit && Boolean(queryTermId))
                }
                onChange={(value) => {
                  const nextValue = value || "";
                  setSelectedTermId(nextValue);
                  if (isEdit) {
                    setSelectedOfferingId("");
                    setOfferings([]);
                    updateValue("termId", nextValue);
                    updateValue("subjectOfferingId", "");
                    if (!isComingFromTeacher) {
                      setSelectedTeacherId("");
                      setTeachers([]);
                      updateValue("teacherId", "");
                    }
                  } else {
                    updateValue("termId", value);
                  }
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={
                  isEdit
                    ? `offering-${selectedOfferingId}-${offeringOptions.length}`
                    : `offering-${selectedTermId}-${selectedOfferingId}-${offeringOptions.length}`
                }
                register={register}
                registerName="subjectOfferingId"
                error={errors.subjectOfferingId?.message}
                label="المادة"
                required
                data={offeringOptions}
                name="name"
                defaultValue={selectedOfferingId}
                disabled={
                  setupLoading ||
                  !selectedClassId ||
                  !selectedTermId ||
                  offeringOptions.length === 0
                }
                onChange={(value) => {
                  const nextValue = value || "";
                  setSelectedOfferingId(nextValue);
                  updateValue("subjectOfferingId", isEdit ? nextValue : value);
                  if (isEdit && !isComingFromTeacher) {
                    setSelectedTeacherId("");
                    setTeachers([]);
                    updateValue("teacherId", "");
                  }
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} lg={4}>
              <Select
                key={
                  isEdit
                    ? `teacher-${selectedTeacherId}-${teacherOptions.length}`
                    : `teacher-${selectedOfferingId}-${selectedTeacherId || queryTeacherId}-${teacherOptions.length}`
                }
                register={register}
                registerName="teacherId"
                error={errors.teacherId?.message}
                label="المعلم (اختياري)"
                data={teacherOptions}
                name="name"
                defaultValue={
                  isEdit
                    ? selectedTeacherId
                    : selectedTeacherId || queryTeacherId
                }
                disabled={
                  setupLoading ||
                  (isEdit ? isComingFromTeacher : Boolean(queryTeacherId)) ||
                  !selectedOfferingId
                }
                onChange={(value) => {
                  setSelectedTeacherId(value || "");
                  updateValue("teacherId", value);
                }}
              />
            </Grid>
          </Grid>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            px: { xs: 1.25, md: 1.6 },
            py: 1.15,
            border: "1px solid rgba(36,74,112,0.08)",
            borderRadius: "16px",
            backgroundColor: "var(--color-cream)",
          }}
        >
          <Stack direction={{ xs: "column-reverse", sm: "row" }} gap={1}>
            <Button
              type="submit"
              disabled={saving || setupLoading || offeringOptions.length === 0}
              variant="contained"
              startIcon={
                saving ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              sx={{
                minHeight: 44,
                px: 2.5,
                borderRadius: "12px",
                background:
                  "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                fontWeight: 800,
              }}
            >
              {saving
                ? "جاري الحفظ..."
                : isEdit
                  ? "حفظ التغييرات"
                  : "حفظ الحصة"}
            </Button>

            <Button
              type="button"
              onClick={() => navigate(-1)}
              variant="outlined"
              startIcon={<CloseRounded />}
              sx={{
                minHeight: 44,
                px: 2.5,
                borderRadius: "12px",
                color: "var(--color-navy)",
                borderColor: "rgba(36,74,112,0.18)",
                fontWeight: 800,
              }}
            >
              إلغاء
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
};

export default LectureForm;
