import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import {
  backendCableDetailSchema,
  backendCableSchema,
} from "@/lib/api/backend-contract";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { getRequestId } from "@/lib/api/request-id";
import { jsonSuccess } from "@/lib/api/responses";

const cableEndSchema = z
  .object({
    siteId: z.number().int().positive().optional(),
    closureId: z.number().int().positive().optional(),
  })
  .strict()
  .refine(
    (end) => (end.siteId === undefined) !== (end.closureId === undefined),
    "Provide exactly one of siteId or closureId.",
  );

const createCableSchema = z
  .object({
    code: z.string().trim().min(1),
    name: z.string().trim().min(1),
    cableType: z.enum(["AERIAL", "UNDERGROUND"]).optional(),
    tubeCount: z.number().int().min(1).max(48),
    coresPerTube: z.number().int().min(1).max(24),
    lengthM: z.number().int().min(0).optional(),
    installedAt: z
      .string()
      .refine((value) => Number.isFinite(Date.parse(value)), "Provide a valid date.")
      .optional(),
    endA: cableEndSchema,
    endB: cableEndSchema,
  })
  .strict();

export async function GET(request: NextRequest): Promise<Response> {
  const requestId = getRequestId(request);

  try {
    const token = request.cookies.get(backendSessionCookie)?.value;
    if (!token) {
      throw new ApiError(
        401,
        "UNAUTHORIZED",
        "Sign in to view cable inventory.",
      );
    }

    const query = new URL(request.url).searchParams;
    for (const key of query.keys()) {
      if (key !== "search") {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "Only the cable search parameter is supported.",
        );
      }
    }

    const searchValues = query.getAll("search");
    if (searchValues.length > 1) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Provide the cable search parameter only once.",
      );
    }

    const search = searchValues[0]?.trim();
    const path = search
      ? `cables?search=${encodeURIComponent(search)}`
      : "cables";
    const cables = await requestBackendData(
      path,
      backendCableSchema.array(),
      { requestId, accessToken: token },
    );
    return jsonSuccess(cables, { requestId });
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const token = request.cookies.get(backendSessionCookie)?.value;
    if (!token) {
      throw new ApiError(
        401,
        "UNAUTHORIZED",
        "Sign in to create cables.",
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ApiError(
          400,
          "INVALID_JSON",
          "The cable request body must be valid JSON.",
        );
      }
      throw error;
    }

    const parsedBody = createCableSchema.safeParse(body);
    if (!parsedBody.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "The cable request body is invalid.",
        parsedBody.error.issues.map((issue) => ({
          path: issue.path.filter(
            (segment): segment is string | number =>
              typeof segment === "string" || typeof segment === "number",
          ),
          message: issue.message,
        })),
      );
    }

    const requestId = getRequestId(request);
    const cable = await requestBackendData(
      "cables",
      backendCableDetailSchema,
      {
        requestId,
        accessToken: token,
        method: "POST",
        body: JSON.stringify(parsedBody.data),
      },
    );
    return jsonSuccess(cable, { requestId });
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}
