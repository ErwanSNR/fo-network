import type { ApiError } from "@/lib/api/errors";
import { requestIdHeader } from "@/lib/api/request-id";

interface JsonSuccessOptions {
  status?: 200 | 201;
  meta?: Record<string, unknown>;
  headers?: HeadersInit;
  requestId?: string;
}

export function jsonSuccess<T>(
  data: T,
  options: JsonSuccessOptions = {},
): Response {
  const headers = new Headers(options.headers);
  headers.set("cache-control", "no-store");

  if (options.requestId) {
    headers.set(requestIdHeader, options.requestId);
  }

  const body =
    options.meta === undefined
      ? { data }
      : { data, meta: options.meta };

  return Response.json(body, {
    status: options.status ?? 200,
    headers,
  });
}

export function jsonCreated<T>(
  data: T,
  location: string,
  requestId: string,
): Response {
  return jsonSuccess(data, {
    status: 201,
    headers: { Location: location },
    requestId,
  });
}

export function jsonError(error: ApiError, requestId: string): Response {
  const headers = new Headers({
    "cache-control": "no-store",
    [requestIdHeader]: requestId,
  });

  return Response.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
        requestId,
      },
    },
    { status: error.status, headers },
  );
}
