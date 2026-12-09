import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { backendUserSchema } from "@/lib/api/backend-contract";
import { getRequestId } from "@/lib/api/request-id";
import { jsonSuccess } from "@/lib/api/responses";

const backendMeSchema = backendUserSchema.extend({
  createdAt: z.string(),
});

export async function GET(request: NextRequest): Promise<Response> {
  const requestId = getRequestId(request);
  try {
    const token = request.cookies.get(backendSessionCookie)?.value;
    if (!token) {
      throw new ApiError(401, "UNAUTHORIZED", "Sign in to access DATACORE.");
    }

    const user = await requestBackendData(
      "auth/me",
      backendMeSchema,
      { requestId, accessToken: token },
    );
    return jsonSuccess({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }, { requestId });
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}
