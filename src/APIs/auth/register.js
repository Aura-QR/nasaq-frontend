import { api } from "../Axios";
import { getApiError } from "../helpers/getApiError";

const ENDPOINT = "/schools/register";

const normalizeText = (value) =>
  String(value || "").trim();

const normalizeEmail = (value) =>
  normalizeText(value).toLowerCase();

const normalizeSlug = (value) =>
  normalizeText(value)
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const normalizePhone = (value) =>
  normalizeText(value).replace(/[\s()-]/g, "");

export const registerRequest = async (payload) => {
  try {
    const rawPhone = payload?.phone?.trim();
    const normalizedPhone = rawPhone ? normalizePhone(rawPhone) : undefined;
    const normalizedCity = normalizeText(payload?.city);
    const normalizedMessage = normalizeText(payload?.message);
    const parsedExpectedStudents =
      payload?.expectedStudents !== "" &&
      payload?.expectedStudents !== null &&
      payload?.expectedStudents !== undefined
        ? Number.parseInt(String(payload.expectedStudents), 10)
        : NaN;

    const requestBody = {
      schoolName: normalizeText(
        payload?.schoolName
      ),

      slug: normalizeSlug(
        payload?.slug
      ),

      schoolEmail: normalizeEmail(
        payload?.schoolEmail
      ),

      ...(normalizedPhone
        ? { phone: normalizedPhone }
        : {}),

      ...(normalizedCity
        ? { city: normalizedCity }
        : {}),

      ...(Number.isFinite(parsedExpectedStudents) &&
      parsedExpectedStudents > 0
        ? { expectedStudents: parsedExpectedStudents }
        : {}),

      ...(normalizedMessage
        ? { message: normalizedMessage }
        : {}),

      ownerName: normalizeText(
        payload?.ownerName
      ),

      ownerUsername: normalizeText(
        payload?.ownerUsername
      ).toLowerCase(),

      ownerEmail: normalizeEmail(
        payload?.ownerEmail
      ),

      ownerPassword:
        payload?.ownerPassword || "",
    };

    const response = await api.post(
      ENDPOINT,
      requestBody
    );

    return response.data;
  } catch (error) {
    return getApiError(
      error,
      "تعذر تسجيل المدرسة"
    );
  }
};

export default registerRequest;
