
import { AppError } from "../../shared/errors/app-error";

const ERP_BASE_URL = process.env.ERP_API_URL;
const ERP_API_KEY = process.env.ERP_API_KEY;

export async function erpRequest<T>(
  path: string
): Promise<T> {
  if (!ERP_BASE_URL) {
    throw new AppError(503, "ERP API URL is not configured");
  }

  const url =
    `${ERP_BASE_URL.replace(/\/$/, "")}/` +
    `${path.replace(/^\//, "")}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(ERP_API_KEY
          ? { Authorization: `Bearer ${ERP_API_KEY}` }
          : {})
      },
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      throw new AppError(
        502,
        `ERP API returned status ${response.status}`
      );
    }

    return await response.json() as T;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(502, "ERP connection failed");
  }
}
