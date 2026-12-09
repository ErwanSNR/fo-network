import { NextRequest } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { backendCableSchema } from "@/lib/api/backend-contract";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { getRequestId } from "@/lib/api/request-id";
import { jsonSuccess } from "@/lib/api/responses";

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
