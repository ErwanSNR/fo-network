import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  backendLoginDataSchema,
} from "@/lib/api/backend-contract";
import {
  apiErrorResponse,
  backendSessionCookie,
  requestBackendData,
} from "@/lib/api/backend-server";
import { getRequestId, requestIdHeader } from "@/lib/api/request-id";
import { parseRequestBody } from "@/lib/api/validation";

const loginRequestSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(1),
  })
  .strict();

export async function POST(request: NextRequest): Promise<Response> {
  const requestId = getRequestId(request);

  try {
    const credentials = await parseRequestBody(request, loginRequestSchema);
    const loginData = await requestBackendData(
      "auth/login",
      backendLoginDataSchema,
      {
        requestId,
        method: "POST",
        body: JSON.stringify(credentials),
        unauthorizedMessage: "Email or password is incorrect.",
      },
    );

    const response = NextResponse.json(
      { data: loginData.user },
      {
        status: 200,
        headers: {
          "cache-control": "no-store",
          [requestIdHeader]: requestId,
        },
      },
    );
    response.cookies.set(backendSessionCookie, loginData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch (error) {
    return apiErrorResponse(error, request);
  }
}
