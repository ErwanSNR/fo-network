import { z } from "zod";

export const backendRoleSchema = z.enum(["ADMIN", "EDITOR", "VIEWER"]);

export const backendUserSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    email: z.string().email(),
    role: backendRoleSchema,
  })
  .strict();

export const backendLoginDataSchema = z
  .object({
    user: backendUserSchema,
    access_token: z.string().min(1),
  })
  .strict();

export const backendSiteReferenceSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    type: z.enum(["POP", "ODC", "ODP", "BUILDING", "OTHER"]),
  })
  .strict();

export const backendClosureReferenceSchema = z
  .object({
    id: z.number().int().positive(),
    code: z.string(),
    name: z.string(),
  })
  .strict();

export const backendCableEndSchema = z
  .object({
    id: z.number().int().positive(),
    cableId: z.number().int().positive(),
    endLabel: z.enum(["A", "B"]),
    siteId: z.number().int().positive().nullable(),
    closureId: z.number().int().positive().nullable(),
    site: backendSiteReferenceSchema.nullable(),
    closure: backendClosureReferenceSchema.nullable(),
  })
  .strict();

export const backendCableSchema = z
  .object({
    id: z.number().int().positive(),
    code: z.string(),
    name: z.string(),
    cableType: z.enum(["AERIAL", "UNDERGROUND"]),
    tubeCount: z.number().int().nonnegative(),
    coreCount: z.number().int().nonnegative(),
    lengthM: z.number().int().nonnegative().nullable(),
    installedAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
    ends: z.array(backendCableEndSchema),
  })
  .strict();

export const backendCoreSchema = z
  .object({
    id: z.number().int().positive(),
    tubeId: z.number().int().positive(),
    coreNumber: z.number().int().positive(),
    color: z.string(),
    status: z.enum(["FREE", "USED", "RESERVED", "DAMAGED"]),
  })
  .strict();

export const backendTubeSchema = z
  .object({
    id: z.number().int().positive(),
    cableId: z.number().int().positive(),
    tubeNumber: z.number().int().positive(),
    color: z.string(),
    coreCapacity: z.number().int().nonnegative(),
    cores: z.array(backendCoreSchema),
  })
  .strict();

export const backendCableDetailSchema = backendCableSchema
  .extend({
    tubes: z.array(backendTubeSchema),
  })
  .strict();

export const backendSuccessEnvelopeSchema = z
  .object({
    statusCode: z.number().int(),
    success: z.literal(true),
    message: z.string(),
    data: z.unknown(),
  })
  .strict();

export const backendErrorEnvelopeSchema = z
  .object({
    statusCode: z.number().int(),
    success: z.literal(false),
    message: z.string(),
    errors: z.unknown(),
    timestamp: z.string(),
  })
  .strict();

export type BackendUser = z.infer<typeof backendUserSchema>;
export type BackendCable = z.infer<typeof backendCableSchema>;
export type BackendCableDetail = z.infer<typeof backendCableDetailSchema>;
export type BackendCableEnd = z.infer<typeof backendCableEndSchema>;
