import { api } from "../Axios";
import { getApiError } from "../helpers/getApiError";

const ENDPOINT = "/platform/schools";

export const PLATFORM_SCHOOLS_UPDATED_EVENT =
  "nasaq:platform-schools-updated";

export const notifyPlatformSchoolsUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(PLATFORM_SCHOOLS_UPDATED_EVENT)
    );
  }
};

const cleanQueryParams = (params = {}) => {
  const cleaned = {};

  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    const stringValue = String(value).trim();
    if (!stringValue) {
      return;
    }

    cleaned[key] = stringValue;
  });

  return cleaned;
};

export const getPlatformSchools = async (params = {}) => {
  try {
    const response = await api.get(ENDPOINT, {
      params: cleanQueryParams(params),
    });

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تحميل المدارس"
    );
  }
};

export const getPlatformSchoolById = async (
  schoolId
) => {
  try {
    const response = await api.get(
      `${ENDPOINT}/${schoolId}`
    );

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تحميل بيانات المدرسة"
    );
  }
};

export const updatePlatformSchool = async (
  schoolId,
  payload
) => {
  try {
    const response = await api.patch(
      `${ENDPOINT}/${schoolId}`,
      payload
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تحديث المدرسة"
    );
  }
};

export const approvePlatformSchool = async (
  schoolId,
  payload
) => {
  try {
    const response = await api.post(
      `${ENDPOINT}/${schoolId}/approve`,
      payload
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر قبول وتفعيل المدرسة"
    );
  }
};

export const rejectPlatformSchool = async (
  schoolId,
  payload
) => {
  try {
    const response = await api.post(
      `${ENDPOINT}/${schoolId}/reject`,
      payload
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر رفض الطلب"
    );
  }
};

export const renewPlatformSchool = async (
  schoolId,
  payload
) => {
  try {
    const response = await api.post(
      `${ENDPOINT}/${schoolId}/renew`,
      payload
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تجديد الاشتراك"
    );
  }
};

export const suspendPlatformSchool = async (
  schoolId,
  payload = {}
) => {
  try {
    const response = await api.patch(
      `${ENDPOINT}/${schoolId}/suspend`,
      payload
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر إيقاف المدرسة"
    );
  }
};

export const activatePlatformSchool = async (
  schoolId,
  payload = {}
) => {
  try {
    const body = payload?.endsAt
      ? { endsAt: payload.endsAt }
      : {};

    const response = await api.patch(
      `${ENDPOINT}/${schoolId}/activate`,
      body
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر إعادة تفعيل المدرسة"
    );
  }
};

export const updatePlatformSchoolNotes = async (
  schoolId,
  adminNotes
) => {
  try {
    const response = await api.patch(
      `${ENDPOINT}/${schoolId}/notes`,
      { adminNotes }
    );

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر حفظ الملاحظات الداخلية"
    );
  }
};

export const setPlatformSchoolOwnerPassword = async (
  schoolId,
  newPassword
) => {
  try {
    const response = await api.post(
      `${ENDPOINT}/${schoolId}/owner-password`,
      { newPassword }
    );

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تعيين كلمة مرور المالك"
    );
  }
};

export const deletePlatformSchool = async (
  schoolId
) => {
  try {
    const response = await api.delete(
      `${ENDPOINT}/${schoolId}`
    );

    notifyPlatformSchoolsUpdated();

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر حذف الطلب"
    );
  }
};

export default getPlatformSchools;
