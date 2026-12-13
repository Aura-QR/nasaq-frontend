import {
  Box,
  Button,
  CircularProgress,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  AddCircleOutlineRounded,
  AssignmentRounded,
  AttachFileRounded,
  CloseRounded,
  CloudUploadRounded,
  DeleteOutlineRounded,
  EditNoteRounded,
  GradeRounded,
  InfoOutlined,
  SaveRounded,
  SchoolRounded,
} from "@mui/icons-material";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";
import Input from "@/components/Input/Input";
import SubjectSelector from "@/components/Selector/SubjectSelector";
import ClassSelectors from "@/components/Selector/ClassSelectors";
import Loading from "@/components/Loading";
import { addProject, editProject } from "@/APIs/school/projects";
import { fetchGradesCriteria } from "@/APIs/school/gradesCriteria";
import { getChangedValues } from "@/utils/helpers/getChangedValues";
import usePermissions from "@/utils/hooks/usePermissions";

import {
  MAX_FILES,
  PROJECT_CARD_SX,
  getErrorMessage,
  getResponseId,
  getResponseList,
  mapProjectToFormValues,
  validateFiles,
} from "./projectForm.logic";

const SectionHeading = ({ icon, title, description, endContent }) => (
  <Stack
    direction={{ xs: "column", sm: "row" }}
    alignItems={{ xs: "stretch", sm: "center" }}
    justifyContent="space-between"
    gap={1}
    sx={{
      pb: 1.25,
      mb: 1.5,
      borderBottom: "1px solid rgba(36,74,112,.07)",
    }}
  >
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box
        sx={{
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          color: "var(--color-gold-dark)",
          backgroundColor: "var(--color-gold-soft)",
          borderRadius: "12px",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography
          sx={{
            color: "var(--color-navy-deep)",
            fontSize: "16px",
            fontWeight: 800,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{
            mt: 0.2,
            color: "var(--color-muted)",
            fontSize: "10px",
          }}
        >
          {description}
        </Typography>
      </Box>
    </Stack>
    {endContent}
  </Stack>
);

const CriteriaStatus = ({
  isEdit,
  loading,
  hasCriteria,
  subjectId,
  academicYear,
  canAdd,
  navigate,
}) => {
  if (!subjectId || !academicYear) {
    return (
      <Paper
        elevation={0}
        sx={{
          ...PROJECT_CARD_SX,
          minHeight: 130,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Stack alignItems="center" spacing={0.7}>
          <InfoOutlined sx={{ color: "var(--color-gold-dark)" }} />
          <Typography
            sx={{ fontWeight: 800, color: "var(--color-navy-deep)" }}
          >
            اختر المادة والسنة الدراسية
          </Typography>
          <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
            بعد الاختيار سنتحقق من وجود توزيع درجات للمادة.
          </Typography>
        </Stack>
      </Paper>
    );
  }

  if (loading) {
    return (
      <Paper
        elevation={0}
        sx={{
          ...PROJECT_CARD_SX,
          minHeight: 130,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Stack alignItems="center" spacing={1}>
          <CircularProgress
            size={25}
            sx={{ color: "var(--color-gold-dark)" }}
          />
          <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
            جاري التحقق من توزيع الدرجات...
          </Typography>
        </Stack>
      </Paper>
    );
  }

  if (hasCriteria) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        ...PROJECT_CARD_SX,
        minHeight: 180,
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        background:
          "linear-gradient(135deg, rgba(255,252,247,.98), rgba(251,240,216,.5))",
      }}
    >
      <Stack alignItems="center" spacing={0.9}>
        <Box
          sx={{
            width: 52,
            height: 52,
            display: "grid",
            placeItems: "center",
            color: "var(--color-gold-dark)",
            backgroundColor: "var(--color-gold-soft)",
            borderRadius: "15px",
          }}
        >
          <GradeRounded />
        </Box>
        <Typography sx={{ fontWeight: 800, color: "var(--color-navy-deep)" }}>
          لا يوجد توزيع درجات لهذه المادة
        </Typography>
        <Typography
          sx={{
            maxWidth: 430,
            color: "var(--color-muted)",
            fontSize: "10px",
          }}
        >
          {isEdit
            ? "يجب إضافة توزيع درجات للمادة في السنة المحددة قبل حفظ المشروع."
            : "يجب إضافة توزيع درجات للمادة في السنة المحددة قبل إنشاء المشروع."}
        </Typography>

        {canAdd ? (
          <Button
            type="button"
            onClick={() => {
              const params = new URLSearchParams({
                subjectId,
                academicYear,
              });
              navigate(`/school/gradesCriteria/add?${params.toString()}`);
            }}
            variant="contained"
            startIcon={<AddCircleOutlineRounded />}
            sx={{
              borderRadius: "12px",
              color: "var(--color-white)",
              background:
                "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
              fontWeight: 800,
              textTransform: "none",
              "& .MuiButton-startIcon": {
                marginLeft: "7px",
                marginRight: 0,
              },
            }}
          >
            إضافة توزيع درجات
          </Button>
        ) : (
          <Typography
            sx={{
              color: "var(--color-danger)",
              fontSize: "10px",
              fontWeight: 700,
            }}
          >
            لا تملك صلاحية إضافة توزيع درجات؛ تواصل مع المسؤول.
          </Typography>
        )}
      </Stack>
    </Paper>
  );
};

const ProjectSelectors = ({
  register,
  errors,
  defaultValues = null,
  setValue,
  onSubjectChange,
  onAcademicYearChange,
}) => {
  const [selectedClassIds, setSelectedClassIds] = useState(
    defaultValues?.classIds || []
  );

  useEffect(() => {
    if (!defaultValues) return;
    setSelectedClassIds(defaultValues.classIds || []);
    setValue("classIds", defaultValues.classIds || []);
  }, [defaultValues, setValue]);

  const handleSubjectChange = (value) => {
    setValue("subjectId", value);
    onSubjectChange?.(value);
  };

  const handleAcademicYearChange = (value) => {
    setValue("academicYear", value);
    setSelectedClassIds([]);
    setValue("classIds", []);
    onAcademicYearChange?.(value);
  };

  return (
    <Grid container spacing={{ xs: 1.5, md: 2 }} alignItems="center">
      <Grid item xs={12} sm={6} lg={4}>
        <SubjectSelector
          register={register}
          errors={errors}
          label="المادة"
          required
          defaultSubjectId={defaultValues?.subjectId}
          onChange={handleSubjectChange}
        />
      </Grid>
      <ClassSelectors
        register={register}
        errors={errors}
        selectedClassIds={selectedClassIds}
        setSelectedClassIds={setSelectedClassIds}
        defaultAcademicYear={defaultValues?.academicYear}
        onAcademicYearChange={handleAcademicYearChange}
        setValue={setValue}
      />
    </Grid>
  );
};

const ProjectForm = ({
  mode = "create",
  id = "",
  project = null,
  projectLoading = false,
}) => {
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm({ defaultValues: { classIds: [] } });

  const [loading, setLoading] = useState(false);
  const [criteriaLoading, setCriteriaLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [defaultValues, setDefaultValues] = useState(null);
  const [subjectId, setSubjectId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [criteria, setCriteria] = useState([]);

  const navigate = useNavigate();
  const criteriaPermissions = usePermissions("gradesCriteria");

  useEffect(() => {
    if (!isEdit || !project) return;

    const mapped = mapProjectToFormValues(project);
    reset(mapped);
    setDefaultValues(mapped);
    setSubjectId(mapped.subjectId);
    setAcademicYear(mapped.academicYear || "");
  }, [isEdit, project, reset]);

  useEffect(() => {
    if (!subjectId || !academicYear) {
      setCriteria([]);
      setCriteriaLoading(false);
      return;
    }

    let active = true;

    const load = async () => {
      setCriteriaLoading(true);
      try {
        const response = await fetchGradesCriteria({
          academicYear,
          subjectId,
        });

        if (!active) return;

        if (!response?.status) {
          setCriteria([]);
          toast.error(
            getErrorMessage(response, "حدث خطأ أثناء جلب توزيع الدرجات")
          );
          return;
        }

        setCriteria(getResponseList(response));
      } catch (error) {
        if (active) {
          setCriteria([]);
          toast.error(
            error?.response?.data?.message ||
              "حدث خطأ أثناء جلب توزيع الدرجات"
          );
        }
      } finally {
        if (active) setCriteriaLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [subjectId, academicYear]);

  const hasCriteria = useMemo(() => {
    if (!subjectId || !academicYear || criteriaLoading) return null;
    return criteria.length > 0;
  }, [subjectId, academicYear, criteria, criteriaLoading]);

  const handleFileChange = (event) => {
    const result = validateFiles(uploadedFiles, event.target.files);
    event.target.value = "";

    if (!result.valid) {
      toast.error(result.message);
      return;
    }

    setUploadedFiles((prev) => [...prev, ...result.files]);
  };

  const onSubmit = async (data) => {
    if (hasCriteria !== true) {
      toast.error("يجب إضافة توزيع درجات للمادة قبل حفظ المشروع");
      return;
    }

    if (isEdit) {
      const normalized = {
        ...data,
        classIds: Array.isArray(data.classIds) ? data.classIds : [],
      };

      const changedData = getChangedValues(normalized, defaultValues, [
        "classes",
        "gradesCriteria",
        "files",
        "subject",
      ]);

      if (!Object.keys(changedData).length) {
        toast.info("لم تحدث أي بيانات للتعديل");
        return;
      }

      setLoading(true);

      try {
        const response = await editProject(changedData, id);

        if (!response?.status) {
          toast.error(
            getErrorMessage(response, "حدث خطأ أثناء تعديل المشروع")
          );
          return;
        }

        toast.success("تم تعديل المشروع بنجاح");
        navigate(`/school/projects/${id}`);
      } catch (error) {
        toast.error(
          error?.response?.data?.message || "حدث خطأ أثناء تعديل المشروع"
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    const classIds = Array.isArray(data.classIds) ? data.classIds : [];
    if (!classIds.length) {
      toast.error("يرجى اختيار فصل واحد على الأقل");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      ["title", "description", "subjectId", "academicYear", "dueDate"].forEach(
        (key) => formData.append(key, data[key])
      );
      classIds.forEach((classId) => formData.append("classIds[]", classId));
      uploadedFiles.forEach((file) => formData.append("files", file));

      const response = await addProject(formData);

      if (!response?.status) {
        toast.error(getErrorMessage(response, "حدث خطأ أثناء إضافة المشروع"));
        return;
      }

      toast.success("تم إضافة المشروع بنجاح");
      const createdId = getResponseId(response);
      navigate(createdId ? `/school/projects/${createdId}` : "/school/projects");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "حدث خطأ أثناء إضافة المشروع"
      );
    } finally {
      setLoading(false);
    }
  };

  if (isEdit && projectLoading && !defaultValues) {
    return <Loading />;
  }

  const showContent = hasCriteria === true && (!isEdit || Boolean(defaultValues));

  return (
    <Container>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        dir="rtl"
        sx={{ width: "100%", pb: 3 }}
      >
        <Paper
          elevation={0}
          sx={{
            px: { xs: 1.25, md: 1.6 },
            py: 1.05,
            border: "1px solid rgba(36,74,112,.08)",
            borderRadius: "16px",
            backgroundColor: "rgba(255,252,247,.9)",
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            gap={1}
          >
            <Back title={isEdit ? "تعديل المشروع" : "إضافة مشروع جديد"} />
            <Typography sx={{ color: "var(--color-muted)", fontSize: "10px" }}>
              {isEdit
                ? "عدّل بيانات المشروع والفصول وموعد التسليم ثم احفظ التغييرات."
                : "اختر المادة والفصول ثم أضف وصف المشروع وموعد التسليم والملفات."}
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={PROJECT_CARD_SX}>
          <SectionHeading
            icon={<SchoolRounded />}
            title="المادة والفصول"
            description={
              isEdit
                ? "راجع المادة والسنة الدراسية والفصول المستهدفة بالمشروع."
                : "حدّد المادة والسنة الدراسية والفصول المستهدفة بالمشروع."
            }
          />
          {(!isEdit || defaultValues) && (
            <ProjectSelectors
              register={register}
              errors={errors}
              defaultValues={isEdit ? defaultValues : null}
              setValue={setValue}
              onSubjectChange={setSubjectId}
              onAcademicYearChange={setAcademicYear}
            />
          )}
        </Paper>

        <CriteriaStatus
          isEdit={isEdit}
          loading={criteriaLoading}
          hasCriteria={hasCriteria}
          subjectId={subjectId}
          academicYear={academicYear}
          canAdd={criteriaPermissions.add}
          navigate={navigate}
        />

        {showContent && (
          <>
            <Paper elevation={0} sx={PROJECT_CARD_SX}>
              <SectionHeading
                icon={isEdit ? <EditNoteRounded /> : <AssignmentRounded />}
                title="محتوى المشروع"
                description={
                  isEdit
                    ? "عدّل عنوان المشروع ووصفه وآخر موعد للتسليم."
                    : "اكتب عنوان المشروع ووصفه وحدّد آخر موعد للتسليم."
                }
              />
              <Grid container spacing={{ xs: 1.5, md: 2 }}>
                <Grid item xs={12}>
                  <Input
                    register={register}
                    registerName="title"
                    error={errors.title?.message}
                    label="عنوان المشروع"
                    required
                    defaultValue={isEdit ? defaultValues.title : undefined}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Input
                    register={register}
                    registerName="description"
                    error={errors.description?.message}
                    label="وصف المشروع"
                    required
                    multiline
                    rows={4}
                    defaultValue={
                      isEdit ? defaultValues.description : undefined
                    }
                  />
                </Grid>
                <Grid item xs={12} sm={6} lg={4}>
                  <Input
                    register={register}
                    registerName="dueDate"
                    error={errors.dueDate?.message}
                    label="تاريخ التسليم"
                    required
                    type="date"
                    defaultValue={isEdit ? defaultValues.dueDate : undefined}
                  />
                </Grid>
              </Grid>
            </Paper>

            {!isEdit && (
              <Paper elevation={0} sx={PROJECT_CARD_SX}>
                <SectionHeading
                  icon={<AttachFileRounded />}
                  title="الملفات المرفقة"
                  description="ملفات PDF فقط، بحد أقصى 10 ملفات و20 ميجابايت لكل ملف."
                  endContent={
                    <Typography
                      sx={{
                        color: "var(--color-navy)",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      {uploadedFiles.length} / {MAX_FILES}
                    </Typography>
                  }
                />

                <Box
                  component="label"
                  htmlFor="project-files"
                  sx={{
                    minHeight: 140,
                    display: "grid",
                    placeItems: "center",
                    textAlign: "center",
                    cursor:
                      uploadedFiles.length >= MAX_FILES
                        ? "not-allowed"
                        : "pointer",
                    border: "2px dashed rgba(36,74,112,.18)",
                    borderRadius: "16px",
                    backgroundColor: "rgba(36,74,112,.025)",
                  }}
                >
                  <input
                    id="project-files"
                    type="file"
                    hidden
                    multiple
                    accept="application/pdf,.pdf"
                    disabled={uploadedFiles.length >= MAX_FILES}
                    onChange={handleFileChange}
                  />
                  <Stack alignItems="center" spacing={0.8}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        display: "grid",
                        placeItems: "center",
                        color: "var(--color-gold-dark)",
                        backgroundColor: "var(--color-gold-soft)",
                        borderRadius: "14px",
                      }}
                    >
                      <CloudUploadRounded />
                    </Box>
                    <Typography sx={{ fontSize: "12px", fontWeight: 800 }}>
                      اضغط لاختيار ملفات PDF
                    </Typography>
                    <Typography
                      sx={{ color: "var(--color-muted)", fontSize: "9.5px" }}
                    >
                      يمكن اختيار أكثر من ملف في المرة الواحدة
                    </Typography>
                  </Stack>
                </Box>

                {!!uploadedFiles.length && (
                  <Stack spacing={0.8} sx={{ mt: 1.25 }}>
                    {uploadedFiles.map((file, index) => (
                      <Paper
                        key={`${file.name}-${file.size}-${index}`}
                        elevation={0}
                        sx={{
                          px: 1.2,
                          py: 0.9,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          border: "1px solid rgba(36,74,112,.08)",
                          borderRadius: "12px",
                          backgroundColor: "var(--color-white)",
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            noWrap
                            title={file.name}
                            sx={{ fontSize: "11px", fontWeight: 800 }}
                          >
                            {file.name}
                          </Typography>
                          <Typography
                            sx={{ color: "var(--color-muted)", fontSize: "9px" }}
                          >
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </Typography>
                        </Box>
                        <IconButton
                          type="button"
                          onClick={() =>
                            setUploadedFiles((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                          sx={{
                            color: "var(--color-danger)",
                            backgroundColor: "rgba(201,79,79,.07)",
                            borderRadius: "10px",
                          }}
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            )}
          </>
        )}

        <Paper elevation={0} sx={{ ...PROJECT_CARD_SX, p: 1.15 }}>
          <Stack direction={{ xs: "column-reverse", sm: "row" }} gap={1}>
            <Button
              type="submit"
              disabled={
                loading ||
                (isEdit && projectLoading) ||
                criteriaLoading ||
                hasCriteria !== true
              }
              variant="contained"
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              sx={{
                width: { xs: "100%", sm: 180 },
                minHeight: 44,
                borderRadius: "12px",
                color: "var(--color-white)",
                background:
                  "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                fontWeight: 800,
                textTransform: "none",
                "& .MuiButton-startIcon": {
                  marginLeft: "7px",
                  marginRight: 0,
                },
              }}
            >
              {loading
                ? "جاري الحفظ..."
                : isEdit
                  ? "حفظ التغييرات"
                  : "حفظ المشروع"}
            </Button>
            <Button
              type="button"
              onClick={() => navigate(-1)}
              variant="outlined"
              startIcon={<CloseRounded />}
              sx={{
                width: { xs: "100%", sm: 145 },
                minHeight: 44,
                borderRadius: "12px",
                color: "var(--color-navy)",
                fontWeight: 800,
                textTransform: "none",
                "& .MuiButton-startIcon": {
                  marginLeft: "7px",
                  marginRight: 0,
                },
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

export default ProjectForm;
