import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";
import { AuditLogQuery } from "./audit.types";

class AuditService {
  async findAll(query: AuditLogQuery) {
    const skip = (query.page - 1) * query.limit;

    const where = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.entityId ? { entityId: query.entityId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {})
            }
          }
        : {})
    };

    const [logs, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        },
        skip,
        take: query.limit
      }),
      prisma.auditLog.count({ where })
    ]);

    return {
      logs,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async findById(id: string) {
    const log = await prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true
          }
        }
      }
    });

    if (!log) {
      throw new AppError(404, "Audit log not found");
    }

    return log;
  }

  async findByUser(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [logs, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.auditLog.count({
        where: { userId }
      })
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async findByEntity(
    entityType: string,
    entityId: string,
    page: number,
    limit: number
  ) {
    const skip = (page - 1) * limit;

    const where = {
      entityType,
      entityId
    };

    const [logs, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.auditLog.count({ where })
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getSummary() {
    const [
      totalLogs,
      logins,
      assignments,
      relocations,
      capacityChanges,
      slotChanges,
      erpSyncs
    ] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.count({
        where: { action: "LOGIN" }
      }),
      prisma.auditLog.count({
        where: { action: "ASSIGN" }
      }),
      prisma.auditLog.count({
        where: { action: "RELOCATE" }
      }),
      prisma.auditLog.count({
        where: { action: "CAPACITY_CHANGE" }
      }),
      prisma.auditLog.count({
        where: {
          action: {
            in: ["SLOT_BLOCK", "SLOT_UNBLOCK", "ACTIVATE", "DEACTIVATE"]
          }
        }
      }),
      prisma.erpSyncLog.groupBy({
        by: ["status"],
        _count: { id: true }
      })
    ]);

    return {
      totalLogs,
      userActivity: {
        logins
      },
      assignments,
      relocations,
      capacityChanges,
      slotStatusChanges: slotChanges,
      erpSynchronization: Object.fromEntries(
        erpSyncs.map((item) => [item.status, item._count.id])
      )
    };
  }

  async getErpSyncHistory(
    page: number,
    limit: number,
    status?: "SUCCESS" | "FAILED" | "IN_PROGRESS"
  ) {
    const skip = (page - 1) * limit;

    const where = status ? { status } : {};

    const [logs, total] = await prisma.$transaction([
      prisma.erpSyncLog.findMany({
        where,
        orderBy: {
          startedAt: "desc"
        },
        skip,
        take: limit
      }),
      prisma.erpSyncLog.count({ where })
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}

export const auditService = new AuditService();