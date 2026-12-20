
import { z } from "zod";

export const uuidParamSchema = z.string().uuid();

export const storageListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  storageType: z.enum([
    "PALLET",
    "BOX",
    "GENERAL",
    "MIXED",
    "CUSTOM"
  ]).optional(),
  status: z.enum([
    "RECEIVED",
    "IN_STORAGE",
    "RESERVED",
    "PICKED",
    "DISPATCHED",
    "DAMAGED",
    "BLOCKED"
  ]).optional()
});

export type StorageListInput = z.infer<
  typeof storageListSchema
>;
