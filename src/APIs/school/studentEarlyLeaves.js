import { api } from "../Axios";
import getApiError from "@/shared/api/getApiError";

const endpoint = "/attendance/early-leaves";

const request = async (config) => {
  try {
    const response = await api.request(config);
    return response.data ?? { status: true };
  } catch (error) {
    return getApiError(error, "تعذر تنفيذ عملية الاستئذان");
  }
};

export const fetchStudentEarlyLeaves = (params, signal) =>
  request({ url: endpoint, params, signal });

export const fetchMyEarlyLeaves = (signal) =>
  request({ url: `${endpoint}/me`, signal });

export const createStudentEarlyLeave = (data) =>
  request({ method: "post", url: endpoint, data });

export const deleteStudentEarlyLeave = (id) =>
  request({ method: "delete", url: `${endpoint}/${encodeURIComponent(id)}` });
