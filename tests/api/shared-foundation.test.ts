import assert from "node:assert/strict";
import { test } from "node:test";
import { z, ZodError } from "zod";
import {
  ApiError,
  DatabaseConfigurationError,
  toApiError,
} from "@/lib/api/errors";
import { parsePaginationQuery } from "@/lib/api/pagination";
import { jsonCreated, jsonError, jsonSuccess } from "@/lib/api/responses";
import { getRequestId } from "@/lib/api/request-id";
import {
  parseRequestBody,
  parseUuidRouteParam,
} from "@/lib/api/validation";
import {
  updateCableSchema,
  updateCoreSchema,
  updateTubeSchema,
} from "@/features/inventory/schemas";
import {
  updateClosureCableSchema,
  updateClosureSchema,
} from "@/features/closures/schemas";
import {
  updateConnectionEndpointSchema,
  updateSpliceConnectionSchema,
} from "@/features/connections/schemas";
import {
  updateClientConnectionSchema,
  updateClientSchema,
} from "@/features/clients/schemas";

test("pagination defaults, bounds, cursor format, and duplicate parameters", () => {
  assert.deepEqual(parsePaginationQuery(new URLSearchParams()), { limit: 25 });
  assert.deepEqual(
    parsePaginationQuery(
      new URLSearchParams(
        "limit=100&cursor=123e4567-e89b-42d3-a456-426614174000",
      ),
    ),
    {
      limit: 100,
      cursor: "123e4567-e89b-42d3-a456-426614174000",
    },
  );

  for (const query of [
    "limit=0",
    "limit=101",
    "limit=1.5",
    "limit=2&limit=3",
    "cursor=not-a-uuid",
    "cursor=123e4567-e89b-42d3-a456-426614174000&cursor=123e4567-e89b-42d3-a456-426614174001",
  ]) {
    assert.throws(() => parsePaginationQuery(new URLSearchParams(query)), ZodError);
  }
});

test("UUID route parameter validation returns safe field details", () => {
  assert.equal(
    parseUuidRouteParam("123e4567-e89b-42d3-a456-426614174000", "cableId"),
    "123e4567-e89b-42d3-a456-426614174000",
  );

  assert.throws(
    () => parseUuidRouteParam("invalid", "cableId"),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === "VALIDATION_ERROR" &&
      error.details?.[0]?.path[0] === "cableId",
  );
});

test("request body parser distinguishes invalid JSON from schema errors", async () => {
  const bodySchema = z.object({ label: z.string() }).strict();
  const validRequest = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ label: "sample" }),
  });
  assert.deepEqual(await parseRequestBody(validRequest, bodySchema), {
    label: "sample",
  });

  const invalidJsonRequest = new Request("http://localhost/api", {
    method: "POST",
    body: "{",
  });
  await assert.rejects(
    parseRequestBody(invalidJsonRequest, bodySchema),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === "INVALID_JSON",
  );

  const invalidShapeRequest = new Request("http://localhost/api", {
    method: "POST",
    body: JSON.stringify({ label: 123 }),
  });
  await assert.rejects(
    parseRequestBody(invalidShapeRequest, bodySchema),
    ZodError,
  );
});

test("all update schemas reject empty objects and accept a non-empty patch", () => {
  const cases = [
    [updateCableSchema, { displayName: "Cable" }],
    [updateTubeSchema, { tubeIdentifier: "A" }],
    [updateCoreSchema, { allocationStatus: "allocated" }],
    [updateClosureSchema, { displayName: "Closure" }],
    [updateClosureCableSchema, { entryPosition: "north" }],
    [updateSpliceConnectionSchema, { condition: "splice" }],
    [updateConnectionEndpointSchema, { endpointRole: "input" }],
    [updateClientSchema, { displayName: "Client" }],
    [updateClientConnectionSchema, { serviceOrPathRole: "primary" }],
  ] as const;

  for (const [schema, patch] of cases) {
    assert.equal(schema.safeParse({}).success, false);
    assert.equal(schema.safeParse(patch).success, true);
  }
});

test("request IDs reuse safe values and replace invalid values", () => {
  const safeRequest = new Request("http://localhost/api", {
    headers: { "x-request-id": "gateway-123:abc" },
  });
  assert.equal(getRequestId(safeRequest), "gateway-123:abc");

  const invalidRequest = new Request("http://localhost/api", {
    headers: { "x-request-id": "x".repeat(129) },
  });
  assert.match(
    getRequestId(invalidRequest),
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );
});

test("Prisma and configuration errors map to safe API errors", () => {
  const referenceError = toApiError(createPrismaError("P2003"), "create");
  assert.equal(referenceError.status, 404);
  assert.equal(referenceError.code, "REFERENCE_NOT_FOUND");

  const deleteError = toApiError(createPrismaError("P2003"), "delete");
  assert.equal(deleteError.status, 409);
  assert.equal(deleteError.code, "RESOURCE_IN_USE");

  assert.equal(toApiError(createPrismaError("P2002")).code, "CONFLICT");
  assert.equal(toApiError(createPrismaError("P2025")).status, 404);

  const unavailableError = toApiError(new DatabaseConfigurationError());
  assert.equal(unavailableError.status, 503);
  assert.equal(unavailableError.code, "SERVICE_UNAVAILABLE");

  const unexpectedError = toApiError(new Error("secret SQL and credentials"));
  assert.equal(unexpectedError.status, 500);
  assert.equal(unexpectedError.code, "INTERNAL_ERROR");
  assert.equal(unexpectedError.message.includes("secret"), false);
});

test("Zod errors do not expose submitted values in API details", () => {
  const result = z.number().safeParse("private-value");
  assert.equal(result.success, false);
  if (result.success) {
    return;
  }

  const apiError = toApiError(result.error);
  assert.equal(apiError.status, 400);
  assert.equal(apiError.code, "VALIDATION_ERROR");
  assert.equal(JSON.stringify(apiError.details).includes("private-value"), false);
});

test("response helpers use stable envelopes and avoid caching", async () => {
  const success = jsonSuccess(
    { id: "cable-id" },
    { meta: { nextCursor: null }, requestId: "request-123" },
  );
  assert.equal(success.status, 200);
  assert.equal(success.headers.get("cache-control"), "no-store");
  assert.equal(success.headers.get("x-request-id"), "request-123");
  assert.deepEqual(await success.json(), {
    data: { id: "cable-id" },
    meta: { nextCursor: null },
  });

  const created = jsonCreated(
    { id: "cable-id" },
    "/api/v1/cables/cable-id",
    "request-456",
  );
  assert.equal(created.status, 201);
  assert.equal(created.headers.get("location"), "/api/v1/cables/cable-id");

  const error = toApiError(createPrismaError("P2003"), "delete");
  const errorResponse = jsonError(error, "request-789");
  assert.equal(errorResponse.status, 409);
  assert.equal(errorResponse.headers.get("x-request-id"), "request-789");
  const errorBody = await errorResponse.json();
  assert.equal(errorBody.error.code, "RESOURCE_IN_USE");
  assert.equal(JSON.stringify(errorBody).includes("sensitive"), false);
});

function createPrismaError(code: string): Error & { code: string } {
  const error = new Error("sensitive SQL details");
  error.name = "PrismaClientKnownRequestError";
  return Object.assign(error, { code });
}
