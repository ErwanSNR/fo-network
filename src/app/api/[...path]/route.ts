import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { getRequestId } from "@/lib/api/request-id";
import { jsonSuccess } from "@/lib/api/responses";

interface PathContext {
  params: Promise<{ path: string[] }>;
}

const allowedCollections = new Set([
  "sites",
  "closures",
  "cables",
  "splices",
  "clients",
  "circuits",
  "trace",
  "topology",
]);

async function proxy(request: NextRequest, context: PathContext, method: "GET" | "POST" | "PATCH" | "DELETE") {
  const requestId = getRequestId(request);
  try {
    const token = request.cookies.get(backendSessionCookie)?.value;
    if (!token) throw new ApiError(401, "UNAUTHORIZED", "Sign in to use the network API.");

    const { path } = await context.params;
    if (!path.length || !allowedCollections.has(path[0])) {
      throw new ApiError(404, "NOT_FOUND", "The API resource was not found.");
    }
    if (path.some((segment) => !/^[A-Za-z0-9_-]+$/.test(segment))) {
      throw new ApiError(400, "VALIDATION_ERROR", "The API path is invalid.");
    }

    const url = new URL(request.url);
    const suffix = path.join("/");
    const query = url.search ? url.search : "";
    let body: string | undefined;
    if (method === "POST" || method === "PATCH") {
      body = await request.text();
      if (!body) throw new ApiError(400, "INVALID_JSON", "Request body is required.");
    }

    const data = await requestBackendData(
      `${suffix}${query}`,
      z.unknown(),
      { requestId, accessToken: token, method, body },
    );
    return jsonSuccess(data, { requestId });
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}

export function GET(request: NextRequest, context: PathContext) {
  return proxy(request, context, "GET");
}

export function POST(request: NextRequest, context: PathContext) {
  return proxy(request, context, "POST");
}

export function PATCH(request: NextRequest, context: PathContext) {
  return proxy(request, context, "PATCH");
}

export function DELETE(request: NextRequest, context: PathContext) {
  return proxy(request, context, "DELETE");
}
