import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const optionalTextSchema = z.string().trim().min(1).nullable().optional();
export const optionalTimestampSchema = z
  .iso.datetime({ offset: true })
  .nullable()
  .optional();
