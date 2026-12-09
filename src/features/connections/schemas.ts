import { z } from "zod";
import {
  optionalTextSchema,
  optionalTimestampSchema,
  uuidSchema,
} from "@/schemas/primitives";

export const createSpliceConnectionSchema = z
  .object({
    closureId: uuidSchema.nullable().optional(),
    condition: z.string().trim().min(1),
    operationalStatus: optionalTextSchema,
    verificationStatus: optionalTextSchema,
    sourceOrEvidence: optionalTextSchema,
    recordedAt: optionalTimestampSchema,
    verifiedAt: optionalTimestampSchema,
    notes: optionalTextSchema,
  })
  .strict();

export const updateSpliceConnectionSchema = z
  .object({
    closureId: uuidSchema.nullable().optional(),
    condition: z.string().trim().min(1).optional(),
    operationalStatus: optionalTextSchema,
    verificationStatus: optionalTextSchema,
    sourceOrEvidence: optionalTextSchema,
    recordedAt: optionalTimestampSchema,
    verifiedAt: optionalTimestampSchema,
    notes: optionalTextSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const createConnectionEndpointSchema = z
  .object({
    spliceConnectionId: uuidSchema,
    coreId: uuidSchema,
    endpointRole: optionalTextSchema,
  })
  .strict();

export const updateConnectionEndpointSchema = z
  .object({
    spliceConnectionId: uuidSchema.optional(),
    coreId: uuidSchema.optional(),
    endpointRole: optionalTextSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateSpliceConnectionInput = z.infer<
  typeof createSpliceConnectionSchema
>;
export type UpdateSpliceConnectionInput = z.infer<
  typeof updateSpliceConnectionSchema
>;
export type CreateConnectionEndpointInput = z.infer<
  typeof createConnectionEndpointSchema
>;
export type UpdateConnectionEndpointInput = z.infer<
  typeof updateConnectionEndpointSchema
>;
