
import { z } from "zod";

export const createRelocationSchema = z.object({
  storageUnitId: z.string().uuid(),
  destinationSlotId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
  notes: z.string().trim().max(1000).optional()
});

export const relocationListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  storageUnitId: z.string().uuid().optional(),
  sourceSlotId: z.string().uuid().optional(),
  destinationSlotId: z.string().uuid().optional()
});

export const uuidSchema = z.string().uuid();

export type CreateRelocationInput =
  z.infer<typeof createRelocationSchema>;

export type RelocationListInput =
  z.infer<typeof relocationListSchema>;
