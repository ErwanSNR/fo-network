import { z } from "zod";

const limitSchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Limit must be a positive whole number.")
  .optional()
  .transform((value) => (value === undefined ? 25 : Number(value)))
  .pipe(z.number().int().min(1).max(100));

export const paginationQuerySchema = z
  .object({
    limit: limitSchema,
    cursor: z.string().uuid().optional(),
  })
  .strict();

export type PaginationQuery = z.output<typeof paginationQuerySchema>;

export function parsePaginationQuery(
  searchParams: URLSearchParams,
): PaginationQuery {
  const limitValues = searchParams.getAll("limit");
  const cursorValues = searchParams.getAll("cursor");

  return paginationQuerySchema.parse({
    ...(limitValues.length > 0
      ? { limit: limitValues.length === 1 ? limitValues[0] : limitValues }
      : {}),
    ...(cursorValues.length > 0
      ? { cursor: cursorValues.length === 1 ? cursorValues[0] : cursorValues }
      : {}),
  });
}
