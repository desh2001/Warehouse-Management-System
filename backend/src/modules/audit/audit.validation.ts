import { z } from "zod";

export const auditListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),

  userId: z.string().uuid().optional(),

  action: z.enum([
    "CREATE",
    "UPDATE",
    "DELETE",
    "LOGIN",
    "LOGOUT",
    "ASSIGN",
    "RELOCATE",
    "DISPATCH",
    "PICK",
    "SYNC",
    "CAPACITY_CHANGE",
    "SLOT_BLOCK",
    "SLOT_UNBLOCK",
    "ACTIVATE",
    "DEACTIVATE"
  ]).optional(),

  entityType: z.string().trim().min(1).max(100).optional(),
  entityId: z.string().trim().min(1).max(100).optional(),

  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
}).refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  { message: "Start date must be before end date" }
);

export const auditIdSchema = z.object({
  id: z.string().uuid()
});

export const auditUserIdSchema = z.object({
  userId: z.string().uuid()
});

export const auditEntitySchema = z.object({
  entityType: z.string().trim().min(1).max(100),
  entityId: z.string().trim().min(1).max(100)
});

export const erpSyncQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["SUCCESS", "FAILED", "IN_PROGRESS"]).optional()
});