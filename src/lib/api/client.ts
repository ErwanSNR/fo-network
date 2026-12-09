import { z } from "zod";
import { ApiError, apiErrorCodeSchema } from "@/lib/api/errors";
import {
  backendCableDetailSchema,
  backendCableSchema,
  backendUserSchema,
  backendSiteSchema,
  backendClosureSchema,
  backendSpliceSchema,
  backendClientSchema,
  backendCircuitSchema,
  backendTopologySchema,
  type BackendCable,
  type BackendCableDetail,
  type BackendUser,
  type BackendSite,
  type BackendClosure,
  type BackendSplice,
  type BackendClient,
  type BackendCircuit,
  type BackendTopology,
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

function displayEndpoint(path: string): string {
  try {
    return new URL(path, "http://localhost").pathname;
  } catch {
    return "/";
  }
}

export async function requestApi<T extends z.ZodType>(
  path: string,
  dataSchema: T,
  init: RequestInit = {},
  fetcher: typeof fetch = fetch,
): Promise<z.output<T>> {
  const endpoint = displayEndpoint(path);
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
        `Request ${endpoint} failed before receiving an HTTP response. Check that the frontend API server is running.`,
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
        `Request ${endpoint} returned invalid JSON (HTTP ${response.status}).`,
      );
    }
    throw error;
  }

  if (!response.ok) {
    const parsedError = clientErrorSchema.safeParse(payload);
    if (parsedError.success) {
      const { code, message, details } = parsedError.data.error;
      throw new ApiError(
        response.status,
        code,
        `${message} (${endpoint}, HTTP ${response.status})`,
        details,
      );
    }
    const mapped = errorForStatus(response.status);
    throw new ApiError(
      mapped.status,
      mapped.code,
      `${mapped.message} (${endpoint}, HTTP ${response.status})`,
      mapped.details,
    );
  }

  const envelope = z
    .object({ data: z.unknown() })
    .strict()
    .safeParse(payload);
  if (!envelope.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      `Request ${endpoint} returned an unexpected response envelope (HTTP ${response.status}).`,
    );
  }

  const parsedData = dataSchema.safeParse(envelope.data.data);
  if (!parsedData.success) {
    throw new ApiError(
      502,
      "UPSTREAM_ERROR",
      `Request ${endpoint} returned data that did not match the expected contract (HTTP ${response.status}).`,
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

export function getCurrentUser(): Promise<BackendUser> {
  return requestApi("/api/auth/me", backendUserSchema);
}

export function getSites(search = "", signal?: AbortSignal): Promise<BackendSite[]> {
  const suffix = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  return requestApi(
    `/api/sites${suffix}`,
    z.array(backendSiteSchema),
    { signal },
  );
}

export function createSite(
  body: Record<string, unknown>,
): Promise<BackendSite> {
  return requestApi("/api/sites", backendSiteSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getClosures(search = "", signal?: AbortSignal): Promise<BackendClosure[]> {
  const suffix = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  return requestApi(
    `/api/closures${suffix}`,
    z.array(backendClosureSchema),
    { signal },
  );
}

export function createClosure(
  body: Record<string, unknown>,
): Promise<BackendClosure> {
  return requestApi("/api/closures", backendClosureSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getSplices(
  closureId?: number,
  signal?: AbortSignal,
): Promise<BackendSplice[]> {
  const suffix =
    closureId !== undefined
      ? `?closureId=${encodeURIComponent(String(closureId))}`
      : "";
  return requestApi(
    `/api/splices${suffix}`,
    z.array(backendSpliceSchema),
    { signal },
  );
}

export function getClosureCores(closureId: number): Promise<unknown> {
  return requestApi(
    `/api/splices/closure/${closureId}/cores`,
    z.unknown(),
  );
}

export function createSplice(
  body: Record<string, unknown>,
): Promise<BackendSplice> {
  return requestApi("/api/splices", backendSpliceSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function createCable(
  body: Record<string, unknown>,
): Promise<BackendCableDetail> {
  return requestApi("/api/cables", backendCableDetailSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function traceSites(
  fromSiteId: number,
  toSiteId: number,
  onlyInUse = false,
): Promise<unknown> {
  const query = new URLSearchParams({
    fromSiteId: String(fromSiteId),
    toSiteId: String(toSiteId),
    onlyInUse: String(onlyInUse),
  });
  return requestApi(`/api/trace/sites?${query.toString()}`, z.unknown());
}

export function traceCore(coreId: number): Promise<unknown> {
  return requestApi(`/api/trace/core/${coreId}`, z.unknown());
}

export function getTopology(
  mode: "NETWORK" | "OBJECT" = "NETWORK",
  includeClients = true,
): Promise<BackendTopology> {
  const query = new URLSearchParams({
    mode,
    includeClients: String(includeClients),
  });
  return requestApi(`/api/topology?${query.toString()}`, backendTopologySchema);
}

export function getClients(search = "", signal?: AbortSignal): Promise<BackendClient[]> {
  const suffix = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return requestApi(`/api/clients${suffix}`, z.array(backendClientSchema), { signal });
}

export function createClient(body: Record<string, unknown>): Promise<BackendClient> {
  return requestApi("/api/clients", backendClientSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getCircuits(search = "", signal?: AbortSignal): Promise<BackendCircuit[]> {
  const suffix = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return requestApi(`/api/circuits${suffix}`, z.array(backendCircuitSchema), { signal });
}

export function createCircuit(body: Record<string, unknown>): Promise<BackendCircuit> {
  return requestApi("/api/circuits", backendCircuitSchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
