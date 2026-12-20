import { prisma } from "../../config/database";
import { writeAuditLog } from "../../shared/audit/audit-logger";
import { capacityService } from "./capacity.service";
import { AppError } from "../../shared/errors/app-error";

import {
  CreateSlotInput,
  UpdateSlotInput,
  ConfigureCapacityInput,
  ListSlotsInput
} from "./slot.validation";

import { Prisma } from "@prisma/client";

export const slotService = {
  // CREATE SLOT
  async create(zoneId: string, data: CreateSlotInput) {
    const zone = await prisma.zone.findUnique({
      where: { id: zoneId },
      include: {
        warehouse: {
          select: { isActive: true }
        }
      }
    });

    if (!zone) {
      throw new AppError(404, "Zone not found");
    }

    if (!zone.isActive || !zone.warehouse.isActive) {
      throw new AppError(
        400,
        "Cannot create a slot under an inactive zone or warehouse"
      );
    }

    try {
      return await prisma.slot.create({
        data: {
          zoneId,
          code: data.code,
          name: data.name,
          description: data.description,
          storageType: data.storageType,
          isBlocked: data.isBlocked
        },
        include: {
          capacityRules: true
        }
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(409, "Slot code already exists in this zone");
      }

      throw error;
    }
  },

  // LIST SLOTS UNDER A ZONE
  async findAll(zoneId: string, query: ListSlotsInput) {
    const zone = await prisma.zone.findUnique({
      where: { id: zoneId },
      select: { id: true }
    });

    if (!zone) {
      throw new AppError(404, "Zone not found");
    }

    const where: Prisma.SlotWhereInput = {
      zoneId,

      ...(query.search && {
        OR: [
          {
            code: {
              contains: query.search,
              mode: "insensitive"
            }
          },
          {
            name: {
              contains: query.search,
              mode: "insensitive"
            }
          }
        ]
      }),

      ...(query.isActive !== undefined && {
        isActive: query.isActive === "true"
      }),

      ...(query.isBlocked !== undefined && {
        isBlocked: query.isBlocked === "true"
      }),

      ...(query.storageType && {
        storageType: query.storageType
      })
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.slot.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { code: "asc" },

        include: {
          capacityRules: true,

          _count: {
            select: {
              contents: {
                where: {
                  releasedAt: null
                }
              }
            }
          }
        }
      }),

      prisma.slot.count({ where })
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  },

  // VIEW SLOT
  async findById(id: string) {
    const slot = await prisma.slot.findUnique({
      where: { id },

      include: {
        zone: {
          include: {
            warehouse: {
              select: {
                id: true,
                code: true,
                name: true
              }
            }
          }
        },

        capacityRules: true,

        contents: {
          where: {
            releasedAt: null
          },
          include: {
            storageUnit: true
          }
        }
      }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    return slot;
  },

  // UPDATE SLOT DETAILS
  async update(id: string, data: UpdateSlotInput) {
    const slot = await this.findById(id);

    // Do not change storage type while storage is present.
    if (
      data.storageType &&
      data.storageType !== slot.storageType &&
      slot.contents.length > 0
    ) {
      throw new AppError(
        409,
        "Cannot change storage type while the slot contains active storage"
      );
    }

    try {
      return await prisma.slot.update({
        where: { id },
        data
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(409, "Slot code already exists in this zone");
      }

      throw error;
    }
  },

  // CONFIGURE CAPACITY
  async configureCapacity(
    id: string,
    data: ConfigureCapacityInput,
    userId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const slot = await tx.slot.findUnique({
        where: { id },
        include: {
          capacityRules: true,
          contents: {
            where: { releasedAt: null },
            include: { storageUnit: true }
          }
        }
      });

      if (!slot) {
        throw new AppError(404, "Slot not found");
      }

      // Calculate existing usage for every new rule.
      for (const rule of data.rules) {
        const used = slot.contents.reduce((total, content) => {
          const quantity = Number(content.quantity);

          if (rule.unit === "COUNT") {
            return total + quantity;
          }

          if (rule.unit === "WEIGHT") {
            return total +
              Number(content.storageUnit.weight ?? 0) * quantity;
          }

          return total +
            Number(content.storageUnit.volume ?? 0) * quantity;
        }, 0);

        if (used > rule.maxValue) {
          throw new AppError(
            409,
            `New ${rule.unit} capacity is below current usage (${used})`
          );
        }
      }

      const oldRules = await tx.slotCapacityRule.findMany({
        where: { slotId: id },
        orderBy: { unit: "asc" }
      });

      // Replace the existing capacity rules.
      await tx.slotCapacityRule.deleteMany({
        where: { slotId: id }
      });

      if (data.rules.length > 0) {
        await tx.slotCapacityRule.createMany({
          data: data.rules.map((rule) => ({
            slotId: id,
            unit: rule.unit,
            maxValue: rule.maxValue
          }))
        });
      }

      const newRules = await tx.slotCapacityRule.findMany({
        where: { slotId: id },
        orderBy: { unit: "asc" }
      });

      await writeAuditLog({
        userId,
        action: "CAPACITY_CHANGE",
        entityType: "SLOT",
        entityId: id,
        description: "Slot capacity rules updated",
        oldValues: {
          capacityRules: oldRules.map((rule) => ({
            unit: rule.unit,
            maxValue: Number(rule.maxValue)
          }))
        },
        newValues: {
          capacityRules: newRules.map((rule) => ({
            unit: rule.unit,
            maxValue: Number(rule.maxValue)
          }))
        }
      }, tx);

      return newRules;
    });
  },

  // BLOCK SLOT
  async block(id: string, userId?: string) {
    const slot = await prisma.slot.findUnique({
      where: { id }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    if (slot.isBlocked) {
      throw new AppError(409, "Slot is already blocked");
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.slot.update({
        where: { id },
        data: { isBlocked: true }
      });

      await writeAuditLog({
        userId,
        action: "SLOT_BLOCK",
        entityType: "SLOT",
        entityId: id,
        description: "Slot blocked",
        oldValues: { isBlocked: false },
        newValues: { isBlocked: true }
      }, tx);

      return updated;
    });
  },

  // UNBLOCK SLOT
  async unblock(id: string, userId?: string) {
    const slot = await prisma.slot.findUnique({
      where: { id }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    if (!slot.isBlocked) {
      throw new AppError(409, "Slot is not blocked");
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.slot.update({
        where: { id },
        data: { isBlocked: false }
      });

      await writeAuditLog({
        userId,
        action: "SLOT_UNBLOCK",
        entityType: "SLOT",
        entityId: id,
        description: "Slot unblocked",
        oldValues: { isBlocked: true },
        newValues: { isBlocked: false }
      }, tx);

      return updated;
    });
  },

  // CALCULATE OCCUPANCY AND AVAILABLE CAPACITY
  async getOccupancy(id: string) {
    const slot = await prisma.slot.findUnique({
      where: { id },

      include: {
        zone: {
          include: {
            warehouse: {
              select: {
                id: true,
                code: true,
                name: true
              }
            }
          }
        },

        capacityRules: true,

        contents: {
          where: {
            releasedAt: null
          },
          include: {
            storageUnit: true
          }
        }
      }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    const capacityStatuses = await capacityService.getCapacityStatus(id);
    const capacity = capacityStatuses.map((status) => ({
      unit: status.unit,
      capacity: status.maximum,
      used: status.used,
      available: status.available,
      utilizationPercentage: status.utilizationPercentage
    }));

    const isOccupied = slot.contents.length > 0;

    return {
      slot: {
        id: slot.id,
        code: slot.code,
        name: slot.name,
        storageType: slot.storageType,
        isActive: slot.isActive,
        isBlocked: slot.isBlocked
      },

      location: {
        warehouse: slot.zone.warehouse,
        zone: {
          id: slot.zone.id,
          code: slot.zone.code,
          name: slot.zone.name
        }
      },

      summary: {
        isOccupied,
        storageUnitCount: slot.contents.length,
        isAvailable: slot.isActive && !slot.isBlocked
      },

      capacity
    };
  }
};