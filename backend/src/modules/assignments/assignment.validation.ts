
import { z } from "zod";

export const recommendAssignmentSchema = z.object({
  storageUnitId: z.string().uuid(),
  warehouseId: z.string().uuid().optional(),
  zoneId: z.string().uuid().optional()
});

export const confirmAssignmentSchema = z.object({
  storageUnitId: z.string().uuid(),
  slotId: z.string().uuid(),
  quantity: z.number().positive().optional(),
  notes: z.string().max(500).optional()
});

export const assignmentListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "CANCELLED",
    "COMPLETED"
  ]).optional(),
  storageUnitId: z.string().uuid().optional(),
  slotId: z.string().uuid().optional()
});

export type RecommendAssignmentInput =
  z.infer<typeof recommendAssignmentSchema>;

export type ConfirmAssignmentInput =
  z.infer<typeof confirmAssignmentSchema>;

export type AssignmentListInput =
  z.infer<typeof assignmentListSchema>;
