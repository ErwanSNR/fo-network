import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { uuidSchema } from "@/schemas/primitives";

export function parseUuidRouteParam(
  value: unknown,
  parameterName = "id",
): string {
  const parsed = uuidSchema.safeParse(value);

  if (!parsed.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "The request is invalid.", [
      {
        path: [parameterName],
        message: "Must be a valid UUID.",
      },
    ]);
  }

  return parsed.data;
}

export async function parseRequestBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }

  return schema.parse(body);
}
