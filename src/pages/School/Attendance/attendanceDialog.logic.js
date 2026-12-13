export const getToday = () => new Date().toISOString().split("T")[0];

export const mapAttendanceItem = (item) => {
  const student =
    item?.student ||
    (item?.studentId && typeof item.studentId === "object"
      ? item.studentId
      : null);

  const classData =
    item?.class ||
    (item?.classId && typeof item.classId === "object" ? item.classId : null);

  return {
    ...item,
    id: item?._id || item?.id,
    _id: item?._id || item?.id,
    name:
      student?.name ||
      [student?.firstName, student?.fatherName, student?.familyName]
        .filter(Boolean)
        .join(" ") ||
      item?.name ||
      "",
    student,
    studentId:
      student?._id ||
      student?.id ||
      (typeof item?.studentId === "string" ? item.studentId : ""),
    class: classData,
    classId:
      classData?._id ||
      classData?.id ||
      (typeof item?.classId === "string" ? item.classId : ""),
    date: item?.date,
  };
};

export const normalizeAttendanceForEdit = (item) => {
  const student =
    item?.student ||
    (item?.studentId && typeof item.studentId === "object"
      ? item.studentId
      : null);

  const classData =
    item?.class ||
    (item?.classId && typeof item.classId === "object" ? item.classId : null);

  const academicYearValue =
    item?.academicYear ||
    item?.academicYearId ||
    classData?.academicYear ||
    classData?.academicYearId;

  const academicYear =
    typeof academicYearValue === "string"
      ? academicYearValue
      : academicYearValue?.name || academicYearValue?.label || "";

  return {
    ...item,
    _id: item?._id || item?.id,
    id: item?._id || item?.id,
    date: item?.date ? String(item.date).split("T")[0] : "",
    academicYear,
    class: classData,
    student,
    classId:
      classData?._id ||
      classData?.id ||
      (typeof item?.classId === "string" ? item.classId : ""),
    studentId:
      student?._id ||
      student?.id ||
      (typeof item?.studentId === "string" ? item.studentId : ""),
  };
};

export const incrementPaginationTotal = (previous) => {
  if (!previous) {
    return previous;
  }

  const totalDocs = Number(previous.totalDocs || 0) + 1;
  const currentLimit = Number(previous.limit || 10);

  return {
    ...previous,
    totalDocs,
    totalPages: Math.ceil(totalDocs / currentLimit),
  };
};

export const buildAttendanceCreatePayload = (formData) => ({
  classId: formData.classId,
  studentId: formData.studentId,
  date: new Date(formData.date).toISOString().split("T")[0],
});

export const prepareAttendanceEditChanges = (changedData) => {
  const next = { ...changedData };
  delete next.academicYear;

  if (next.date) {
    next.date = new Date(next.date).toISOString().split("T")[0];
  }

  return next;
};

export const mergeUpdatedAttendanceItem = (
  previousItems,
  targetItem,
  updatedItem
) => {
  const targetId = targetItem?._id || targetItem?.id;
  return previousItems.map((currentItem) =>
    (currentItem?._id || currentItem?.id) === targetId
      ? { ...currentItem, ...updatedItem }
      : currentItem
  );
};
