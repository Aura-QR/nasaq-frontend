import { api } from "../Axios";
import { getApiError } from "../helpers/getApiError";

const ENDPOINT = "/schools/me/subscription";

export const getMySchoolSubscription = async () => {
  try {
    const response = await api.get(ENDPOINT);

    return {
      status: true,
      data: response.data,
    };
  } catch (error) {
    return getApiError(
      error,
      "تعذر تحميل بيانات اشتراك المدرسة"
    );
  }
};

export default getMySchoolSubscription;
