import { z } from "zod";
import { ApiError, apiErrorCodeSchema } from "@/lib/api/errors";
import {
  backendCableDetailSchema,
  backendCableSchema,
  backendUserSchema,
  type BackendCable,
  type BackendCableDetail,
  type BackendUser,
} from "@/lib/api/backend-contract";

const clientErrorSchema = z
  .object({
    error: z
      .object({
        code: apiErrorCodeSchema,
        message: z.string(),
        details: z
          .array(
            z.object({
              path: z.array(z.union([z.string(), z.number()])),
              message: z.string(),
            }),
          )
          .optional(),
        requestId: z.string().optional(),
      })
      .strict(),
  })
  .strict();

function errorForStatus(status: number): ApiError {
  if (status === 401) {
    return new ApiError(
      status,
      "UNAUTHORIZED",
      "Your session is invalid or has expired.",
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
      status,
      "SERVICE_UNAVAILABLE",
      "The API service is temporarily unavailable.",
    );
  }
  return new ApiError(status, "UPSTREAM_ERROR", "The API request failed.");
}

export async function requestApi<T extends z.ZodType>(
  path: string,
  dataSchema: T,
  init: RequestInit = {},
  fetcher: typeof fetch = fetch,
): Promise<z.output<T>> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");

  let response: Response;
  try {
    response = await fetcher(path, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        "The API service could not be reached.",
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
        "The API returned an invalid response.",
      );
    }
    throw error;
  }

  if (!response.ok) {
    const parsedError = clientErrorSchema.safeParse(payload);
    if (parsedError.success) {
      const { code, message, details } = parsedError.data.error;
      throw new ApiError(response.status, code, message, details);
    }
    throw errorForStatus(response.status);
  }

  const envelope = z
    .object({ data: z.unknown() })
    .strict()
    .safeParse(payload);
  if (!envelope.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      "The API returned data in an unexpected format.",
    );
  }

  const parsedData = dataSchema.safeParse(envelope.data.data);
  if (!parsedData.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      "The API returned data in an unexpected format.",
    );
  }

  return parsedData.data;
}

const cableListSchema = z.array(backendCableSchema);

export function getCables(
  search: string,
  signal?: AbortSignal,
): Promise<BackendCable[]> {
  const query = new URLSearchParams();
  if (search.trim()) {
    query.set("search", search.trim());
  }
  const queryString = query.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return requestApi(`/api/cables${suffix}`, cableListSchema, { signal });
}

export function getCableDetail(
  id: number,
  signal?: AbortSignal,
): Promise<BackendCableDetail> {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(400, "VALIDATION_ERROR", "Cable ID must be a positive integer.");
  }
  return requestApi(`/api/cables/${id}`, backendCableDetailSchema, { signal });
}

const loginResponseSchema = backendUserSchema;

export function login(email: string, password: string): Promise<BackendUser> {
  return requestApi(
    "/api/auth/login",
    loginResponseSchema,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    },
  );
}

export function logout(): Promise<null> {
  return requestApi(
    "/api/auth/logout",
    z.null(),
    { method: "POST" },
  );
}
