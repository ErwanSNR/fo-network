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
import { GET as meRoute } from "@/app/api/auth/me/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as createCableRoute } from "@/app/api/cables/route";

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

const cableDetail = {
  ...cable,
  tubes: [],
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

test("cable POST route forwards an authenticated validated create to Nest", async () => {
  const previousBackendUrl = process.env.BACKEND_API_URL;
  const previousFetch = globalThis.fetch;
  process.env.BACKEND_API_URL = "http://localhost:3001/api/v1";
  let requestUrl = "";
  let requestMethod = "";
  let authorization: string | null = null;
  let requestBody: unknown;
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestMethod = init?.method ?? "";
    authorization = new Headers(init?.headers).get("authorization");
    requestBody = JSON.parse(String(init?.body));
    return Response.json({
      statusCode: 201,
      success: true,
      message: "Created",
      data: cableDetail,
    }, { status: 201 });
  };

  try {
    const response = await createCableRoute(
      new NextRequest("http://localhost/api/cables", {
        method: "POST",
        headers: {
          cookie: "datacore_backend_session=test-jwt-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          code: "KBL-007",
          name: "North feeder",
          cableType: "UNDERGROUND",
          tubeCount: 1,
          coresPerTube: 2,
          endA: { siteId: 2 },
          endB: { closureId: 3 },
        }),
      }),
    );

    assert.equal(response.status, 200);
    assert.equal(requestUrl, "http://localhost:3001/api/v1/cables");
    assert.equal(requestMethod, "POST");
    assert.equal(authorization, "Bearer test-jwt-token");
    assert.deepEqual(requestBody, {
      code: "KBL-007",
      name: "North feeder",
      cableType: "UNDERGROUND",
      tubeCount: 1,
      coresPerTube: 2,
      endA: { siteId: 2 },
      endB: { closureId: 3 },
    });
    assert.equal((await response.json()).data.id, 7);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = previousBackendUrl;
    }
  }
});

test("cable POST validates endpoints and preserves backend role denial", async () => {
  const previousBackendUrl = process.env.BACKEND_API_URL;
  const previousFetch = globalThis.fetch;
  process.env.BACKEND_API_URL = "http://localhost:3001/api/v1";
  let backendCalls = 0;
  globalThis.fetch = async () => {
    backendCalls += 1;
    return Response.json(
      {
        statusCode: 403,
        success: false,
        message: "Forbidden",
        errors: null,
        timestamp: "2026-12-01T10:00:00.000Z",
      },
      { status: 403 },
    );
  };

  try {
    const invalid = await createCableRoute(
      new NextRequest("http://localhost/api/cables", {
        method: "POST",
        headers: {
          cookie: "datacore_backend_session=test-jwt-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          code: "KBL-007",
          name: "North feeder",
          tubeCount: 1,
          coresPerTube: 2,
          endA: { siteId: 2, closureId: 3 },
          endB: { closureId: 4 },
        }),
      }),
    );
    assert.equal(invalid.status, 400);
    assert.equal(backendCalls, 0);

    const forbidden = await createCableRoute(
      new NextRequest("http://localhost/api/cables", {
        method: "POST",
        headers: {
          cookie: "datacore_backend_session=test-jwt-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          code: "KBL-007",
          name: "North feeder",
          tubeCount: 1,
          coresPerTube: 2,
          endA: { siteId: 2 },
          endB: { closureId: 3 },
        }),
      }),
    );
    assert.equal(forbidden.status, 403);
    assert.equal(backendCalls, 1);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = previousBackendUrl;
    }
  }
});

test("backend URL configuration requires exactly one /api/v1 prefix", () => {
  assert.throws(
    () => createBackendUrl("sites", ""),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 503 &&
      error.message.includes("BACKEND_API_URL"),
  );
  assert.throws(
    () => createBackendUrl("sites", "https://backend.example"),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 503 &&
      error.message.includes("/api/v1"),
  );
  assert.throws(
    () => createBackendUrl("sites", "https://backend.example/api/v1/api/v1"),
    (error: unknown) =>
      error instanceof ApiError && error.status === 503,
  );
});

test("backend errors identify the endpoint and upstream status without exposing the response body", async () => {
  await assert.rejects(
    requestBackendData("sites?search=hidden", z.unknown(), {
      requestId: "test-request",
      baseUrl: "https://backend.example/api/v1",
      fetcher: async () =>
        Response.json(
          {
            statusCode: 500,
            success: false,
            message: "private database diagnostic",
            errors: null,
            timestamp: "2026-12-09T00:00:00.000Z",
          },
          { status: 500 },
        ),
    }),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 503 &&
      error.message.includes("GET /api/v1/sites") &&
      error.message.includes("HTTP 500") &&
      !error.message.includes("hidden") &&
      !error.message.includes("private database diagnostic") &&
      !error.message.includes("backend.example"),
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

test("session proxy requires the cookie and forwards it as a bearer token", async () => {
  const previousBackendUrl = process.env.BACKEND_API_URL;
  const previousFetch = globalThis.fetch;
  process.env.BACKEND_API_URL = "https://backend.example/api/v1";
  let authorization: string | null = null;
  let requestedPath = "";
  globalThis.fetch = async (input, init) => {
    requestedPath = new URL(String(input)).pathname;
    authorization = new Headers(init?.headers).get("authorization");
    return Response.json({
      statusCode: 200,
      success: true,
      message: "Profil berhasil diambil",
      data: {
        id: 1,
        name: "Test User",
        email: "test@example.com",
        role: "EDITOR",
        createdAt: "2026-12-09T00:00:00.000Z",
      },
    });
  };

  try {
    const unauthenticated = await meRoute(
      new NextRequest("http://localhost/api/auth/me"),
    );
    assert.equal(unauthenticated.status, 401);
    assert.equal(authorization, null);

    const authenticated = await meRoute(
      new NextRequest("http://localhost/api/auth/me", {
        headers: { cookie: "datacore_backend_session=test-jwt-token" },
      }),
    );
    const body = await authenticated.json();
    assert.equal(authenticated.status, 200);
    assert.equal(requestedPath, "/api/v1/auth/me");
    assert.equal(authorization, "Bearer test-jwt-token");
    assert.deepEqual(body.data, {
      id: 1,
      name: "Test User",
      email: "test@example.com",
      role: "EDITOR",
    });
  } finally {
    globalThis.fetch = previousFetch;
    if (previousBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = previousBackendUrl;
    }
  }
});

test("logout proxy expires the HttpOnly session cookie without a backend call", async () => {
  const response = await logoutRoute(
    new NextRequest("http://localhost/api/auth/logout", { method: "POST" }),
  );
  const body = await response.json();
  const cookie = response.headers.get("set-cookie") ?? "";

  assert.equal(response.status, 200);
  assert.equal(body.data, null);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Max-Age=0/i);
});
