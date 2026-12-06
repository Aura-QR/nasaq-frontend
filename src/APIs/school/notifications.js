import { api } from "../Axios";

const ENDPOINT = "/notifications";

const normalizeSuccess = (response) => {
  const payload = response?.data;

  if (payload?.status === false) {
    return {
      status: false,
      message: payload?.message || "فشلت العملية",
      data: payload?.data,
    };
  }

  return {
    status: true,
    message: payload?.message || "Success",
    data: payload?.data ?? payload,
  };
};

const normalizeFailure = (error, fallback) => ({
  status: false,
  message: error?.response?.data?.message || error?.message || fallback,
});

/** ما يتعرضش للمستخدم — نستخدمه لبناء النص بالعربي من النوع والبيانات. */
export const NOTIFICATION_ICONS = {
  homework_submitted: "note",
  leave_requested: "eventBusy",
  leave_returned: "check",
  staff_leave_returned: "check",
  leave_approved: "check",
  leave_rejected: "close",
  cover_assigned: "person",
  cover_removed: "undo",
  duty_assigned: "shield",
  duty_removed: "undo",
  teacher_late: "schedule",
  late_reason_required: "schedule",
  late_reason_submitted: "note",
  teacher_absence_excuse_submitted: "eventBusy",
  teacher_absence_excuse_reviewed: "note",
  staff_late_reason_submitted: "note",
  staff_late_reason_reviewed: "schedule",
  staff_leave_requested: "eventBusy",
  staff_leave_approved: "check",
  staff_leave_rejected: "close",
  student_absent: "eventBusy",
  student_early_leave: "schedule",
};

export const NOTIFICATION_COLORS = {
  leave_requested: "warning",
  leave_returned: "info",
  staff_leave_returned: "info",
  leave_approved: "success",
  leave_rejected: "error",
  cover_assigned: "info",
  cover_removed: "warning",
  duty_assigned: "info",
  duty_removed: "warning",
  teacher_late: "warning",
  late_reason_required: "warning",
  late_reason_submitted: "info",
  teacher_absence_excuse_submitted: "warning",
  teacher_absence_excuse_reviewed: "info",
  staff_late_reason_submitted: "info",
  staff_late_reason_reviewed: "info",
  staff_leave_requested: "warning",
  staff_leave_approved: "success",
  staff_leave_rejected: "error",
  student_absent: "error",
};

/**
 * GET /notifications
 *
 * الرد بيرجّع العدد غير المقروء جوّه نفس الطلب، فالبادج مش محتاج نداء تاني
 * لما اللستة تكون مفتوحة.
 */
export const fetchNotifications = async ({ unreadOnly, limit } = {}) => {
  try {
    const response = await api.get(ENDPOINT, {
      params: {
        ...(unreadOnly ? { unreadOnly: true } : {}),
        ...(limit ? { limit } : {}),
      },
    });

    return normalizeSuccess(response);
  } catch (error) {
    return normalizeFailure(error, "تعذر تحميل الإشعارات");
  }
};

/** GET /notifications/unread-count — رخيص بما يكفي للاستطلاع الدوري. */
export const fetchUnreadCount = async () => {
  try {
    const response = await api.get(`${ENDPOINT}/unread-count`);
    return normalizeSuccess(response);
  } catch (error) {
    return normalizeFailure(error, "تعذر تحميل عدد الإشعارات");
  }
};

export const markNotificationRead = async (id) => {
  try {
    const response = await api.patch(`${ENDPOINT}/${id}/read`);
    return normalizeSuccess(response);
  } catch (error) {
    return normalizeFailure(error, "تعذر تحديث الإشعار");
  }
};

export const markAllNotificationsRead = async () => {
  try {
    const response = await api.patch(`${ENDPOINT}/read-all`);
    return normalizeSuccess(response);
  } catch (error) {
    return normalizeFailure(error, "تعذر تحديث الإشعارات");
  }
};

/**
 * GET /duty/my-day
 *
 * حصص المدرس وحصص الاحتياطي على نفس الخط. الحصص اللي الاستئذان بيعفيه منها
 * بتيجي متعلّمة `excusedByLeave` مش محذوفة — إخفاؤها هو اللي بيخلي حد يروح
 * لحصة هو أصلًا مستأذن منها.
 */
export const fetchMyDay = async (date) => {
  try {
    const response = await api.get("/duty/my-day", {
      params: date ? { date } : {},
    });

    return normalizeSuccess(response);
  } catch (error) {
    return normalizeFailure(error, "تعذر تحميل يومك");
  }
};

export default {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  fetchMyDay,
};
