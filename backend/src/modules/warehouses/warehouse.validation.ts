import { z } from "zod";

export const createWarehouseSchema = z.object({
  code: z.string().trim().min(2).max(50),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(500).optional(),
  address: z.string().trim().max(500).optional()
});

export const updateWarehouseSchema = z.object({
  code: z.string().trim().min(2).max(50).optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export const warehouseListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  isActive: z.enum(["true", "false"]).optional()
});

export type CreateWarehouseInput = z.infer<
  typeof createWarehouseSchema
>;

export type UpdateWarehouseInput = z.infer<
  typeof updateWarehouseSchema
>;