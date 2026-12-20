import { z } from "zod";

export const createSlotSchema = z.object({
  code: z.string().trim().min(2).max(50),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(500).optional(),

  storageType: z.enum([
    "PALLET",
    "BOX",
    "GENERAL",
    "MIXED",
    "CUSTOM"
  ]),

  isBlocked: z.boolean().optional().default(false)
});

export const updateSlotSchema = z.object({
  code: z.string().trim().min(2).max(50).optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(500).nullable().optional(),

  storageType: z.enum([
    "PALLET",
    "BOX",
    "GENERAL",
    "MIXED",
    "CUSTOM"
  ]).optional(),

  allowedStorageTypes: z.array(
  z.enum(["PALLET", "BOX", "GENERAL", "MIXED", "CUSTOM"])
).optional(),

  isActive: z.boolean().optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export const capacityRuleSchema = z.object({
  unit: z.enum(["COUNT", "WEIGHT", "VOLUME"]),
  maxValue: z.number().positive()
});

export const configureCapacitySchema = z.object({
  rules: z.array(capacityRuleSchema)
    .max(3)
    .refine(
      (rules) =>
        new Set(rules.map((rule) => rule.unit)).size === rules.length,
      { message: "Each capacity unit can only be configured once" }
    )
});

export const listSlotsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  isActive: z.enum(["true", "false"]).optional(),
  isBlocked: z.enum(["true", "false"]).optional(),
  storageType: z.enum([
    "PALLET",
    "BOX",
    "GENERAL",
    "MIXED",
    "CUSTOM"
  ]).optional()
});

export type CreateSlotInput = z.infer<typeof createSlotSchema>;
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;
export type ConfigureCapacityInput = z.infer<typeof configureCapacitySchema>;
export type ListSlotsInput = z.infer<typeof listSlotsSchema>;