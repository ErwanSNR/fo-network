import { NextRequest } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { backendCableDetailSchema } from "@/lib/api/backend-contract";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { getRequestId } from "@/lib/api/request-id";
import { jsonSuccess } from "@/lib/api/responses";

interface CableRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: CableRouteContext,
): Promise<Response> {
  const requestId = getRequestId(request);

  try {
    const token = request.cookies.get(backendSessionCookie)?.value;
    if (!token) {
      throw new ApiError(
        401,
        "UNAUTHORIZED",
        "Sign in to view cable details.",
      );
    }

    const { id } = await context.params;
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Cable ID must be a positive integer.",
      );
    }

    const cable = await requestBackendData(
      `cables/${id}`,
      backendCableDetailSchema,
      { requestId, accessToken: token },
    );
    return jsonSuccess(cable, { requestId });
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}
