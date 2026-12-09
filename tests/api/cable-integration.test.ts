import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { z } from "zod";
import {
  backendCableDetailSchema,
  backendCableSchema,
  backendLoginDataSchema,
} from "@/lib/api/backend-contract";
import { requestApi } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { createBackendUrl, requestBackendData } from "@/lib/api/backend-server";
import { POST as loginRoute } from "@/app/api/auth/login/route";

const cable = {
  id: 7,
  code: "KBL-007",
  name: "North feeder",
  cableType: "UNDERGROUND",
  tubeCount: 1,
  coreCount: 2,
  lengthM: 1200,
  installedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  ends: [
    {
      id: 11,
      cableId: 7,
      endLabel: "A",
      siteId: 2,
      closureId: null,
      site: { id: 2, name: "North site", type: "POP" },
      closure: null,
    },
    {
      id: 12,
      cableId: 7,
      endLabel: "B",
      siteId: null,
      closureId: 3,
      site: null,
      closure: { id: 3, code: "CLS-003", name: "North closure" },
    },
  ],
} as const;

test("cable contracts retain integer IDs and validate nested detail records", () => {
  assert.equal(backendCableSchema.parse(cable).id, 7);
  assert.equal(
    backendCableDetailSchema.parse({
      ...cable,
      tubes: [
        {
          id: 20,
          cableId: 7,
          tubeNumber: 1,
          color: "Blue",
          coreCapacity: 2,
          cores: [
            {
              id: 30,
              tubeId: 20,
              coreNumber: 1,
              color: "Blue",
              status: "FREE",
            },
          ],
        },
      ],
    }).tubes[0].cores[0].status,
    "FREE",
  );
  assert.equal(
    backendCableSchema.safeParse({ ...cable, id: "KBL-007" }).success,
    false,
  );
});

test("browser API client uses same-origin credentials and unwraps data", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const result = await requestApi(
    "/api/cables",
    z.array(backendCableSchema),
    {},
    async (input, init) => {
      requestUrl = String(input);
      requestInit = init;
      return Response.json({ data: [cable] });
    },
  );

  assert.equal(requestUrl, "/api/cables");
  assert.equal(requestInit?.credentials, "same-origin");
  assert.equal(new Headers(requestInit?.headers).has("authorization"), false);
  assert.equal(result[0].id, 7);
});

test("browser API client distinguishes 401 from 403", async () => {
  const cases = [
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
  ] as const;

  for (const [status, code] of cases) {
    await assert.rejects(
      requestApi(
        "/api/cables",
        z.array(backendCableSchema),
        {},
        async () =>
          Response.json(
            { error: { code, message: "Request rejected." } },
            { status },
          ),
      ),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === status &&
        error.code === code,
    );
  }
});

test("backend proxy forwards the bearer token and validates the Nest envelope", async () => {
  let requestedUrl: URL | undefined;
  let authorization: string | null = null;
  const result = await requestBackendData(
    "cables?search=KBL-007",
    backendCableSchema.array(),
    {
      requestId: "test-request",
      accessToken: "test-token",
      baseUrl: "https://backend.example/api/v1",
      fetcher: async (input, init) => {
        requestedUrl = new URL(String(input));
        authorization = new Headers(init?.headers).get("authorization");
        return Response.json({
          statusCode: 200,
          success: true,
          message: "OK",
          data: [cable],
        });
      },
    },
  );

  assert.equal(requestedUrl?.pathname, "/api/v1/cables");
  assert.equal(requestedUrl?.searchParams.get("search"), "KBL-007");
  assert.equal(authorization, "Bearer test-token");
  assert.equal(result[0].id, 7);
  assert.equal(
    createBackendUrl("cables", "https://backend.example/api/v1").toString(),
    "https://backend.example/api/v1/cables",
  );
});

test("backend proxy maps unauthorized and forbidden responses distinctly", async () => {
  const cases = [
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
  ] as const;

  for (const [status, code] of cases) {
    await assert.rejects(
      requestBackendData("cables", backendCableSchema.array(), {
        requestId: "test-request",
        baseUrl: "https://backend.example/api/v1",
        fetcher: async () =>
          Response.json(
            {
              statusCode: status,
              success: false,
              message: "Rejected",
              errors: null,
              timestamp: "2026-12-01T10:00:00.000Z",
            },
            { status },
          ),
      }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === status &&
        error.code === code,
    );
  }
});

test("login proxy stores the JWT in an HttpOnly cookie, not the response body", async () => {
  const previousBackendUrl = process.env.BACKEND_API_URL;
  const previousFetch = globalThis.fetch;
  const token = "test-jwt-token";
  process.env.BACKEND_API_URL = "https://backend.example/api/v1";
  globalThis.fetch = async () =>
    Response.json(
      {
        statusCode: 201,
        success: true,
        message: "Login berhasil",
        data: {
          user: {
            id: 1,
            name: "Test User",
            email: "test@example.com",
            role: "VIEWER",
          },
          access_token: token,
        },
      },
      { status: 201 },
    );

  try {
    const request = new NextRequest("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", password: "example" }),
    });
    const response = await loginRoute(request);
    const body = await response.json();
    const serializedBody = JSON.stringify(body);

    assert.equal(response.status, 200);
    assert.equal(body.data.email, "test@example.com");
    assert.equal(serializedBody.includes(token), false);
    assert.match(response.headers.get("set-cookie") ?? "", /HttpOnly/i);
    assert.match(response.headers.get("set-cookie") ?? "", /SameSite=lax/i);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = previousBackendUrl;
    }
  }
});

test("login response contract requires a user and access token", () => {
  assert.equal(
    backendLoginDataSchema.safeParse({
      user: { id: 1, name: "Test", email: "test@example.com", role: "VIEWER" },
      access_token: "token",
    }).success,
    true,
  );
  assert.equal(
    backendLoginDataSchema.safeParse({
      user: { id: 1, name: "Test", email: "test@example.com", role: "VIEWER" },
    }).success,
    false,
  );
});
