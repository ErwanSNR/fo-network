import { z } from "zod";
import {
  optionalTextSchema,
  uuidSchema,
} from "@/schemas/primitives";

export const createCableSchema = z
  .object({
    assetIdentifier: optionalTextSchema,
    displayName: optionalTextSchema,
    cableType: optionalTextSchema,
    fiberCapacity: z.number().int().positive().nullable().optional(),
  })
  .strict();

export const updateCableSchema = createCableSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "At least one field must be provided." },
);

export const createTubeSchema = z
  .object({
    cableId: uuidSchema,
    tubeIdentifier: optionalTextSchema,
    colorCode: optionalTextSchema,
  })
  .strict();

export const updateTubeSchema = z
  .object({
    cableId: uuidSchema.optional(),
    tubeIdentifier: optionalTextSchema,
    colorCode: optionalTextSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const createCoreSchema = z
  .object({
    tubeId: uuidSchema,
    coreIdentifier: optionalTextSchema,
    allocationStatus: optionalTextSchema,
    operationalStatus: optionalTextSchema,
  })
  .strict();

export const updateCoreSchema = z
  .object({
    tubeId: uuidSchema.optional(),
    coreIdentifier: optionalTextSchema,
    allocationStatus: optionalTextSchema,
    operationalStatus: optionalTextSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateCableInput = z.infer<typeof createCableSchema>;
export type UpdateCableInput = z.infer<typeof updateCableSchema>;
export type CreateTubeInput = z.infer<typeof createTubeSchema>;
export type UpdateTubeInput = z.infer<typeof updateTubeSchema>;
export type CreateCoreInput = z.infer<typeof createCoreSchema>;
export type UpdateCoreInput = z.infer<typeof updateCoreSchema>;
