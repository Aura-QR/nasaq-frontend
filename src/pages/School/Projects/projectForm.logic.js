export const MAX_FILES = 10;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

export const PROJECT_CARD_SX = {
  mt: 1.25,
  p: { xs: 1.5, md: 2 },
  border: "1px solid rgba(36,74,112,.08)",
  borderRadius: "18px",
  backgroundColor: "var(--color-cream)",
  boxShadow: "0 12px 28px rgba(18,47,77,.06)",
  "& .MuiFormControl-root": { width: "100%", margin: 0 },
  "& .MuiInputBase-root, & .MuiOutlinedInput-root": {
    minHeight: 48,
    backgroundColor: "var(--color-white)",
    borderRadius: "12px",
  },
  "& .MuiInputLabel-root": {
    px: 0.65,
    backgroundColor: "var(--color-cream)",
    fontSize: "10.5px",
    fontWeight: 700,
  },
};

export const getResponseData = (response) =>
  response?.data?.data || response?.data || response;

export const getResponseId = (response) => {
  const payload = getResponseData(response);
  return (
    payload?._id ||
    payload?.id ||
    payload?.project?._id ||
    payload?.project?.id ||
    ""
  );
};

export const getResponseList = (response) => {
  const payload = getResponseData(response);
  if (Array.isArray(payload)) return payload;
  return payload?.docs || payload?.items || payload?.results || [];
};

export const getErrorMessage = (response, fallback) =>
  response?.message ||
  response?.data?.message ||
  (typeof response === "string" ? response : fallback);

export const validateFiles = (currentFiles, selectedFiles) => {
  const files = Array.from(selectedFiles || []);

  if (files.some((file) => file.type !== "application/pdf")) {
    return {
      valid: false,
      message: "نوع الملف غير مدعوم. الرجاء رفع ملفات PDF فقط.",
    };
  }

  if (currentFiles.length + files.length > MAX_FILES) {
    return {
      valid: false,
      message: "يمكنك رفع 10 ملفات كحد أقصى",
    };
  }

  if (files.some((file) => file.size > MAX_FILE_SIZE)) {
    return {
      valid: false,
      message: "حجم الملف يجب ألا يتجاوز 20 ميجابايت",
    };
  }

  return { valid: true, files };
};

export const mapProjectToFormValues = (project) => {
  const subjectData = project?.subject || {};
  const classIds = (
    Array.isArray(project?.classes)
      ? project.classes
      : Array.isArray(project?.classIds)
        ? project.classIds
        : []
  )
    .map((item) => item?._id || item?.id || item)
    .filter(Boolean);

  const mapped = {
    ...project,
    subjectId:
      project?.subjectId ||
      subjectData?._id ||
      subjectData?.id ||
      subjectData ||
      "",
    classIds,
    dueDate: project?.dueDate ? String(project.dueDate).slice(0, 10) : "",
  };

  delete mapped.subject;
  delete mapped.classes;

  return mapped;
};
