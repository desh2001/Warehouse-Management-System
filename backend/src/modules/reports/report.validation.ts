import { z } from "zod";

export const reportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
}).refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  { message: "Invalid date range" }
);

export const movementReportQuerySchema = reportQuerySchema.extend({
  movementType: z.enum([
    "RECEIVED",
    "ASSIGNED",
    "RELOCATED",
    "PICKED",
    "DISPATCHED",
    "ADJUSTED"
  ]).optional()
});

export const dispatchReportQuerySchema = reportQuerySchema.extend({
  status: z.enum([
    "DRAFT",
    "IN_PROGRESS",
    "PICKED",
    "DISPATCH_PENDING",
    "DISPATCHED",
    "CANCELLED"
  ]).optional()
});