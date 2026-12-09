import { NextRequest, NextResponse } from "next/server";
import { backendSessionCookie } from "@/lib/api/backend-server";
import { getRequestId, requestIdHeader } from "@/lib/api/request-id";

export async function POST(request: NextRequest): Promise<Response> {
  const requestId = getRequestId(request);
  const response = NextResponse.json(
    { data: null },
    {
      status: 200,
      headers: {
        "cache-control": "no-store",
        [requestIdHeader]: requestId,
      },
    },
  );
  response.cookies.set(backendSessionCookie, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}
