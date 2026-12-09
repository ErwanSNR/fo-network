import { z } from "zod";
import { optionalTextSchema, uuidSchema } from "@/schemas/primitives";

export const createClosureSchema = z
  .object({
    closureIdentifier: optionalTextSchema,
    displayName: optionalTextSchema,
    locationDescription: optionalTextSchema,
  })
  .strict();

export const updateClosureSchema = createClosureSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "At least one field must be provided." },
);

export const createClosureCableSchema = z
  .object({
    closureId: uuidSchema,
    cableId: uuidSchema,
    segmentOrEntryReference: optionalTextSchema,
    entryPosition: optionalTextSchema,
    exitPosition: optionalTextSchema,
  })
  .strict();

export const updateClosureCableSchema = z
  .object({
    closureId: uuidSchema.optional(),
    cableId: uuidSchema.optional(),
    segmentOrEntryReference: optionalTextSchema,
    entryPosition: optionalTextSchema,
    exitPosition: optionalTextSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateClosureInput = z.infer<typeof createClosureSchema>;
export type UpdateClosureInput = z.infer<typeof updateClosureSchema>;
export type CreateClosureCableInput = z.infer<typeof createClosureCableSchema>;
export type UpdateClosureCableInput = z.infer<typeof updateClosureCableSchema>;
