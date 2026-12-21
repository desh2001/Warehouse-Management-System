import { Prisma } from "@prisma/client";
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
      oldData: input.oldValues ?? Prisma.JsonNull,
      newData: input.newValues ?? Prisma.JsonNull,
      ipAddress: input.ipAddress ?? null
    }
  });
}