import { z, ZodError } from "zod";

export const apiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "INVALID_JSON",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "REFERENCE_NOT_FOUND",
  "CONFLICT",
  "RESOURCE_IN_USE",
  "RELATION_CONFLICT",
  "SERVICE_UNAVAILABLE",
  "UPSTREAM_ERROR",
  "INTERNAL_ERROR",
]);

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export interface ApiErrorDetail {
  path: Array<string | number>;
  message: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class DatabaseConfigurationError extends Error {
  constructor() {
    super("DATABASE_URL must be set before the PostgreSQL client is initialized.");
    this.name = "DatabaseConfigurationError";
  }
}

export type PrismaOperation = "create" | "update" | "delete" | "read" | "unknown";

function isPrismaError(
  error: unknown,
): error is Error & { code: string } {
  if (!(error instanceof Error) || !error.name.startsWith("PrismaClient")) {
    return false;
  }

  return "code" in error && typeof error.code === "string";
}

export function toApiError(
  error: unknown,
  operation: PrismaOperation = "unknown",
): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof DatabaseConfigurationError) {
    return new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "The service is temporarily unavailable.",
    );
  }

  if (error instanceof ZodError) {
    return new ApiError(
      400,
      "VALIDATION_ERROR",
      "The request is invalid.",
      error.issues.map((issue) => ({
        path: issue.path.filter(
          (segment): segment is string | number =>
            typeof segment === "string" || typeof segment === "number",
        ),
        message: issue.message,
      })),
    );
  }

  if (!isPrismaError(error)) {
    return new ApiError(
      500,
      "INTERNAL_ERROR",
      "An unexpected error occurred.",
    );
  }

  if (["P1000", "P1001", "P1002", "P1008", "P1017"].includes(error.code)) {
    return new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "The service is temporarily unavailable.",
    );
  }

  switch (error.code) {
    case "P2002":
      return new ApiError(
        409,
        "CONFLICT",
        "The request conflicts with existing data.",
      );
    case "P2003":
      if (operation === "create" || operation === "update") {
        return new ApiError(
          404,
          "REFERENCE_NOT_FOUND",
          "A referenced record was not found.",
        );
      }

      if (operation === "delete") {
        return new ApiError(
          409,
          "RESOURCE_IN_USE",
          "The record cannot be removed while related records exist.",
        );
      }

      return new ApiError(
        409,
        "RELATION_CONFLICT",
        "The operation conflicts with related records.",
      );
    case "P2014":
      return new ApiError(
        409,
        "RELATION_CONFLICT",
        "The operation conflicts with related records.",
      );
    case "P2025":
      return new ApiError(404, "NOT_FOUND", "The requested record was not found.");
    default:
      return new ApiError(
        500,
        "INTERNAL_ERROR",
        "An unexpected error occurred.",
      );
  }
}
