import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";
import {
  CreateWarehouseInput,
  UpdateWarehouseInput
} from "./warehouse.validation";

export class WarehouseService {

  // CREATE WAREHOUSE
  async create(data: CreateWarehouseInput) {
    try {
      return await prisma.warehouse.create({
        data: {
          code: data.code,
          name: data.name,
          description: data.description,
          address: data.address
        }
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(409, "Warehouse code already exists");
      }

      throw error;
    }
  }

  // LIST WAREHOUSES
  async findAll(query: {
    page: number;
    limit: number;
    search?: string;
    isActive?: string;
  }) {
    const { page, limit, search, isActive } = query;

    const where: Prisma.WarehouseWhereInput = {
      ...(search
        ? {
            OR: [
              { code: { contains: search, mode: "insensitive" } },
              { name: { contains: search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(isActive !== undefined
        ? { isActive: isActive === "true" }
        : {})
    };

    const [warehouses, total] = await prisma.$transaction([
      prisma.warehouse.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              zones: true
            }
          }
        }
      }),
      prisma.warehouse.count({ where })
    ]);

    return {
      items: warehouses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  // GET SINGLE WAREHOUSE
  async findById(id: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      include: {
        zones: {
          orderBy: { code: "asc" },
          include: {
            _count: {
              select: { slots: true }
            }
          }
        }
      }
    });

    if (!warehouse) {
      throw new AppError(404, "Warehouse not found");
    }

    return warehouse;
  }

  // UPDATE WAREHOUSE
  async update(id: string, data: UpdateWarehouseInput) {
    await this.ensureExists(id);

    try {
      return await prisma.warehouse.update({
        where: { id },
        data
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(409, "Warehouse code already exists");
      }

      throw error;
    }
  }

  // ACTIVATE WAREHOUSE
  async activate(id: string) {
    await this.ensureExists(id);

    return prisma.warehouse.update({
      where: { id },
      data: { isActive: true }
    });
  }

  // DEACTIVATE WAREHOUSE
  async deactivate(id: string) {
    await this.ensureExists(id);

    return prisma.warehouse.update({
      where: { id },
      data: { isActive: false }
    });
  }

  // CHECK WAREHOUSE EXISTS
  private async ensureExists(id: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!warehouse) {
      throw new AppError(404, "Warehouse not found");
    }
  }

  // WAREHOUSE OCCUPANCY
  async getOccupancy(id: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      include: {
        zones: {
          where: { isActive: true },
          include: {
            slots: {
              where: { isActive: true },
              include: {
                capacityRules: true,
                contents: {
                  where: { releasedAt: null },
                  include: {
                    storageUnit: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!warehouse) {
      throw new AppError(404, "Warehouse not found");
    }

    const slots = warehouse.zones.flatMap((zone) =>
      zone.slots.map((slot) => {
        const occupied = slot.contents.length > 0;

        const used = {
          COUNT: 0,
          WEIGHT: 0,
          VOLUME: 0
        };

        for (const content of slot.contents) {
          const quantity = Number(content.quantity);

          used.COUNT += quantity;

          used.WEIGHT +=
            Number(content.storageUnit.weight ?? 0) * quantity;

          used.VOLUME +=
            Number(content.storageUnit.volume ?? 0) * quantity;
        }

        const capacity = slot.capacityRules.map((rule) => {
          const maxValue = Number(rule.maxValue);
          const usedValue = used[rule.unit];

          return {
            unit: rule.unit,
            maximum: maxValue,
            used: usedValue,
            available: Math.max(0, maxValue - usedValue),
            utilizationPercentage:
              maxValue > 0
                ? Number(((usedValue / maxValue) * 100).toFixed(2))
                : null
          };
        });

        return {
          id: slot.id,
          code: slot.code,
          zoneCode: warehouse.zones.find(
            (zone) => zone.slots.some((item) => item.id === slot.id)
          )?.code,
          storageType: slot.storageType,
          occupied,
          blocked: slot.isBlocked,
          capacity
        };
      })
    );

    const totalSlots = slots.length;
    const occupiedSlots = slots.filter((slot) => slot.occupied).length;
    const availableSlots = totalSlots - occupiedSlots;

    const capacitySummary = {
      COUNT: { maximum: 0, used: 0 },
      WEIGHT: { maximum: 0, used: 0 },
      VOLUME: { maximum: 0, used: 0 }
    };

    for (const slot of slots) {
      for (const rule of slot.capacity) {
        capacitySummary[rule.unit].maximum += rule.maximum;
        capacitySummary[rule.unit].used += rule.used;
      }
    }

    const capacityUtilization = Object.entries(capacitySummary).map(
      ([unit, values]) => ({
        unit,
        maximum: values.maximum,
        used: values.used,
        available: Math.max(0, values.maximum - values.used),
        utilizationPercentage:
          values.maximum > 0
            ? Number(
                ((values.used / values.maximum) * 100).toFixed(2)
              )
            : null
      })
    );

    return {
      warehouse: {
        id: warehouse.id,
        code: warehouse.code,
        name: warehouse.name,
        isActive: warehouse.isActive
      },
      summary: {
        totalZones: warehouse.zones.length,
        totalSlots,
        occupiedSlots,
        availableSlots,
        slotOccupancyPercentage:
          totalSlots > 0
            ? Number(((occupiedSlots / totalSlots) * 100).toFixed(2))
            : 0
      },
      capacityUtilization,
      zones: warehouse.zones.map((zone) => ({
        id: zone.id,
        code: zone.code,
        name: zone.name,
        totalSlots: zone.slots.length,
        occupiedSlots: zone.slots.filter(
          (slot) => slot.contents.length > 0
        ).length
      }))
    };
  }
}

export const warehouseService = new WarehouseService();