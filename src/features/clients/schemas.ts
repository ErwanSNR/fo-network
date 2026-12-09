import { z } from "zod";
import {
  optionalTextSchema,
  optionalTimestampSchema,
  uuidSchema,
} from "@/schemas/primitives";

export const createClientSchema = z
  .object({
    clientIdentifier: optionalTextSchema,
    displayName: optionalTextSchema,
  })
  .strict();

export const updateClientSchema = createClientSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "At least one field must be provided." },
);

export const createClientConnectionSchema = z
  .object({
    clientId: uuidSchema,
    coreId: uuidSchema,
    serviceOrPathRole: optionalTextSchema,
    verificationStatus: optionalTextSchema,
    sourceOrEvidence: optionalTextSchema,
    validFrom: optionalTimestampSchema,
    validTo: optionalTimestampSchema,
  })
  .strict();

export const updateClientConnectionSchema = z
  .object({
    clientId: uuidSchema.optional(),
    coreId: uuidSchema.optional(),
    serviceOrPathRole: optionalTextSchema,
    verificationStatus: optionalTextSchema,
    sourceOrEvidence: optionalTextSchema,
    validFrom: optionalTimestampSchema,
    validTo: optionalTimestampSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateClientConnectionInput = z.infer<
  typeof createClientConnectionSchema
>;
export type UpdateClientConnectionInput = z.infer<
  typeof updateClientConnectionSchema
>;
