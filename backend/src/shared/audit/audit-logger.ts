import { Prisma, AuditAction } from "@prisma/client";
import { prisma } from "../../config/database";
import { CreateAuditLogInput } from "../../modules/audit/audit.types";

type AuditDatabase = Prisma.TransactionClient | typeof prisma;

export async function writeAuditLog(
  input: CreateAuditLogInput,
  database: AuditDatabase = prisma
) {
  return database.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
      oldValues: input.oldValues ?? Prisma.JsonNull,
      newValues: input.newValues ?? Prisma.JsonNull,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null
    }
  });
}