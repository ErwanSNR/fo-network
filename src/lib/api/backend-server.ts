import { ApiError, toApiError } from "@/lib/api/errors";
import {
  backendErrorEnvelopeSchema,
  backendSuccessEnvelopeSchema,
} from "@/lib/api/backend-contract";
import { getRequestId } from "@/lib/api/request-id";
import { jsonError } from "@/lib/api/responses";
import { z } from "zod";

export const backendSessionCookie = "datacore_backend_session";

interface BackendRequestOptions {
  requestId: string;
  accessToken?: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: string;
  unauthorizedMessage?: string;
  baseUrl?: string;
  fetcher?: typeof fetch;
}

function configurationError(): ApiError {
  return new ApiError(
    503,
    "SERVICE_UNAVAILABLE",
    "BACKEND_API_URL is missing or invalid. Configure the Next.js server with the Nest API base URL ending in /api/v1.",
  );
}

export function createBackendUrl(
  path: string,
  baseUrl = process.env.BACKEND_API_URL,
): URL {
  if (!baseUrl) {
    throw configurationError();
  }

  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    throw configurationError();
  }

  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  ) {
    throw configurationError();
  }

  if (
    !/(^|\/)api\/v1\/?$/.test(base.pathname) ||
    /\/api\/v1\/api\/v1\/?$/.test(base.pathname)
  ) {
    throw configurationError();
  }

  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }

  return new URL(path.replace(/^\/+/, ""), base);
}

function mapBackendError(
  status: number,
  payload: unknown,
  unauthorizedMessage?: string,
): ApiError {
  const parsed = backendErrorEnvelopeSchema.safeParse(payload);
  const backendError = parsed.success ? parsed.data : undefined;

  if (status === 401) {
    return new ApiError(
      status,
      "UNAUTHORIZED",
      unauthorizedMessage ?? "Your session is invalid or has expired.",
    );
  }
  if (status === 403) {
    return new ApiError(
      status,
      "FORBIDDEN",
      "You do not have permission to access this resource.",
    );
  }
  if (status >= 500) {
    return new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "The backend service is temporarily unavailable.",
    );
  }

  const details = Array.isArray(backendError?.errors)
    ? backendError.errors
        .filter((detail): detail is string => typeof detail === "string")
        .map((message) => ({ path: [], message }))
    : undefined;

  if (status === 400) {
    return new ApiError(
      status,
      "VALIDATION_ERROR",
      backendError?.message ?? "The backend rejected the request.",
      details,
    );
  }
  if (status === 404) {
    return new ApiError(
      status,
      "NOT_FOUND",
      backendError?.message ?? "The requested record was not found.",
    );
  }
  if (status === 409) {
    return new ApiError(
      status,
      "CONFLICT",
      backendError?.message ?? "The request conflicts with existing data.",
    );
  }

  return new ApiError(
    status,
    "UPSTREAM_ERROR",
    "The backend request failed.",
  );
}

export async function requestBackendData<T extends z.ZodType>(
  path: string,
  dataSchema: T,
  options: BackendRequestOptions,
): Promise<z.output<T>> {
  const method = options.method ?? "GET";
  const requestUrl = createBackendUrl(path, options.baseUrl);
  const endpoint = requestUrl.pathname;
  const headers = new Headers({
    accept: "application/json",
    "x-request-id": options.requestId,
  });
  if (options.accessToken) {
    headers.set("authorization", `Bearer ${options.accessToken}`);
  }
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await (options.fetcher ?? fetch)(
      requestUrl,
      {
        method,
        headers,
        body: options.body,
        cache: "no-store",
      },
    );
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        `Backend request ${method} ${endpoint} failed before receiving an HTTP response. Check that Nest is running and BACKEND_API_URL points to it.`,
      );
    }
    throw error;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError(
        502,
        "UPSTREAM_ERROR",
        `Backend request ${method} ${endpoint} returned invalid JSON (HTTP ${response.status}).`,
      );
    }
    throw error;
  }

  if (!response.ok) {
    const mapped = mapBackendError(
      response.status,
      payload,
      options.unauthorizedMessage,
    );
    const safeMessage =
      response.status >= 500
        ? `Backend request ${method} ${endpoint} failed with HTTP ${response.status}. Check Nest startup, database configuration, and backend logs.`
        : `${mapped.message} (${method} ${endpoint}, HTTP ${response.status})`;
    throw new ApiError(
      mapped.status,
      mapped.code,
      safeMessage,
      mapped.details,
    );
  }

  const envelope = backendSuccessEnvelopeSchema.safeParse(payload);
  if (!envelope.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      `Backend request ${method} ${endpoint} returned an unexpected response envelope (HTTP ${response.status}).`,
    );
  }

  const parsedData = dataSchema.safeParse(envelope.data.data);
  if (!parsedData.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      `Backend request ${method} ${endpoint} returned data that did not match the expected contract (HTTP ${response.status}).`,
    );
  }

  return parsedData.data;
}

export function apiErrorResponse(error: unknown, request: Request): Response {
  const apiError =
    error instanceof ApiError
      ? error
      : error instanceof TypeError
        ? new ApiError(
            503,
            "SERVICE_UNAVAILABLE",
            "The backend service could not be reached.",
          )
        : toApiError(error);

  return jsonError(apiError, getRequestId(request));
}
