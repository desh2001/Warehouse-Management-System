import { z } from "zod";

export const createPickingSchema = z.object({
  containerId: z.string().uuid()
});

export const pickItemSchema = z.object({
  notes: z.string().trim().max(500).optional()
});

export const pickingIdSchema = z.object({
  id: z.string().uuid()
});

export const pickingItemParamsSchema = z.object({
  id: z.string().uuid(),
  itemId: z.string().uuid()
});

export const pickingListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum([
    "DRAFT",
    "IN_PROGRESS",
    "PICKED",
    "DISPATCH_PENDING",
    "DISPATCHED",
    "CANCELLED"
  ]).optional()
});