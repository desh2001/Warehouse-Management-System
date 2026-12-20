import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export const dashboardDateFilterSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
}).refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  { message: "Start date must be before end date" }
);