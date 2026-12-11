import type { ErrorCode, ErrorDataResponse } from "@map-gallery/shared";
import { getAdminToken } from "../utils/auth";

export const API_BASE = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | undefined;

  constructor(status: number, message: string, code?: ErrorCode) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function requestData<T>(
  path: string,
  options: { method?: string; body?: unknown; keepalive?: boolean } = {},
): Promise<T> {
  const token = getAdminToken();
  const isFormData = options.body instanceof FormData;

  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body !== undefined && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body:
      options.body === undefined
        ? undefined
        : isFormData
          ? (options.body as FormData)
          : JSON.stringify(options.body),
    keepalive: options.keepalive,
  });

  const body = (await response.json().catch(() => null)) as
    T | ErrorDataResponse | null;

  if (!response.ok) {
    const errorResponse = body as ErrorDataResponse | null;

    throw new ApiError(
      response.status,
      errorResponse?.error?.message ?? `Request failed: ${response.status}`,
      errorResponse?.error?.code,
    );
  }

  return body as T;
}
