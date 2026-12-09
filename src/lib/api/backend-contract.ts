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

export const backendSiteSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    type: z.enum(["POP", "ODC", "ODP", "BUILDING", "OTHER"]),
    address: z.string().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .catchall(z.unknown());

export const backendClosureSchema = z
  .object({
    id: z.number().int().positive(),
    code: z.string(),
    name: z.string(),
    siteId: z.number().int().positive().nullable(),
    closureType: z.string().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    locationNote: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .catchall(z.unknown());

export const backendSpliceSchema = z
  .object({
    id: z.number().int().positive(),
    closure: backendClosureReferenceSchema,
    coreA: z.object({
      id: z.number().int().positive(),
      cable: z.object({ id: z.number().int().positive(), code: z.string(), name: z.string() }),
      tubeNumber: z.number().int().positive(),
      tubeColor: z.string(),
      coreNumber: z.number().int().positive(),
      coreColor: z.string(),
      status: z.enum(["FREE", "USED", "RESERVED", "DAMAGED"]),
    }),
    coreB: z.object({
      id: z.number().int().positive(),
      cable: z.object({ id: z.number().int().positive(), code: z.string(), name: z.string() }),
      tubeNumber: z.number().int().positive(),
      tubeColor: z.string(),
      coreNumber: z.number().int().positive(),
      coreColor: z.string(),
      status: z.enum(["FREE", "USED", "RESERVED", "DAMAGED"]),
    }),
    spliceType: z.enum(["FUSION", "MECHANICAL"]),
    lossDb: z.number().nullable(),
    trayNo: z.number().int().positive().nullable(),
    splicedAt: z.string().nullable(),
    note: z.string().nullable(),
  })
  .catchall(z.unknown());

export const backendClientSchema = z
  .object({
    id: z.number().int().positive(),
    siteId: z.number().int().positive(),
    name: z.string(),
    status: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .catchall(z.unknown());

export const backendCircuitSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    siteAId: z.number().int().positive(),
    siteBId: z.number().int().positive(),
    clientId: z.number().int().positive().nullable(),
    status: z.string(),
    note: z.string().nullable(),
  })
  .catchall(z.unknown());

export const backendTopologySchema = z
  .object({
    mode: z.enum(["NETWORK", "OBJECT"]),
    nodes: z.array(
      z
        .object({
          id: z.string(),
          type: z.enum(["SITE", "CLOSURE", "CLIENT", "CABLE"]),
          label: z.string(),
          position: z
            .object({ lat: z.number(), lng: z.number() })
            .strict()
            .nullable(),
          data: z.record(z.string(), z.unknown()),
        })
        .strict(),
    ),
    edges: z.array(
      z
        .object({
          id: z.string(),
          type: z.enum(["CABLE", "CABLE_END", "CLIENT_LINK", "LOCATED_IN"]),
          source: z.string(),
          target: z.string(),
          label: z.string().optional(),
          data: z.record(z.string(), z.unknown()),
        })
        .strict(),
    ),
    stats: z.object({ nodes: z.number().int(), edges: z.number().int() }).strict(),
    warnings: z.array(z.string()),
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
export type BackendSite = z.infer<typeof backendSiteSchema>;
export type BackendClosure = z.infer<typeof backendClosureSchema>;
export type BackendSplice = z.infer<typeof backendSpliceSchema>;
export type BackendClient = z.infer<typeof backendClientSchema>;
export type BackendCircuit = z.infer<typeof backendCircuitSchema>;
export type BackendTopology = z.infer<typeof backendTopologySchema>;
