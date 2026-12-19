import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";
import {
  CreateZoneInput,
  UpdateZoneInput,
  ListZonesInput
} from "./zone.validation";

export const zoneService = {
  async create(warehouseId: string, data: CreateZoneInput) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: warehouseId }
    });

    if (!warehouse) {
      throw new AppError(404, "Warehouse not found");
    }

    if (!warehouse.isActive) {
      throw new AppError(400, "Cannot create a zone under an inactive warehouse");
    }

    try {
      return await prisma.zone.create({
        data: {
          warehouseId,
          code: data.code,
          name: data.name,
          description: data.description
        }
      });
    } catch (error: any) {
      if (error.code === "P2002") {
        throw new AppError(409, "Zone code already exists in this warehouse");
      }
      throw error;
    }
  },

  async findAll(warehouseId: string, query: ListZonesInput) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: warehouseId },
      select: { id: true }
    });

    if (!warehouse) {
      throw new AppError(404, "Warehouse not found");
    }

    const where: any = {
      warehouseId,
      ...(query.search && {
        OR: [
          { code: { contains: query.search, mode: "insensitive" } },
          { name: { contains: query.search, mode: "insensitive" } }
        ]
      }),
      ...(query.isActive !== undefined && {
        isActive: query.isActive === "true"
      })
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.zone.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { code: "asc" },
        include: {
          _count: {
            select: { slots: true }
          }
        }
      }),
      prisma.zone.count({ where })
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

  async findById(id: string) {
    const zone = await prisma.zone.findUnique({
      where: { id },
      include: {
        warehouse: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        _count: {
          select: { slots: true }
        }
      }
    });

    if (!zone) {
      throw new AppError(404, "Zone not found");
    }

    return zone;
  },

  async update(id: string, data: UpdateZoneInput) {
    await this.findById(id);

    try {
      return await prisma.zone.update({
        where: { id },
        data
      });
    } catch (error: any) {
      if (error.code === "P2002") {
        throw new AppError(409, "Zone code already exists in this warehouse");
      }
      throw error;
    }
  },

  async getOccupancy(id: string) {
    const zone = await prisma.zone.findUnique({
      where: { id },
      include: {
        warehouse: {
          select: { id: true, code: true, name: true }
        },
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
          },
          orderBy: { code: "asc" }
        }
      }
    });

    if (!zone) {
      throw new AppError(404, "Zone not found");
    }

    let occupiedSlots = 0;
    let blockedSlots = 0;

    const capacityTotals: Record<
      string,
      { capacity: number; used: number; available: number }
    > = {
      COUNT: { capacity: 0, used: 0, available: 0 },
      WEIGHT: { capacity: 0, used: 0, available: 0 },
      VOLUME: { capacity: 0, used: 0, available: 0 }
    };

    const slots = zone.slots.map((slot) => {
      if (slot.contents.length > 0) occupiedSlots++;
      if (slot.isBlocked) blockedSlots++;

      const capacities = slot.capacityRules.map((rule) => {
        const capacity = Number(rule.maxValue);

        const used = slot.contents.reduce((total, content) => {
          const quantity = Number(content.quantity);

          if (rule.unit === "COUNT") {
            return total + quantity;
          }

          if (rule.unit === "WEIGHT") {
            return total + Number(content.storageUnit.weight ?? 0) * quantity;
          }

          if (rule.unit === "VOLUME") {
            return total + Number(content.storageUnit.volume ?? 0) * quantity;
          }

          return total;
        }, 0);

        const available = Math.max(0, capacity - used);

        capacityTotals[rule.unit].capacity += capacity;
        capacityTotals[rule.unit].used += used;
        capacityTotals[rule.unit].available += available;

        return {
          unit: rule.unit,
          capacity,
          used,
          available,
          utilizationPercentage:
            capacity > 0 ? Number(((used / capacity) * 100).toFixed(2)) : 0
        };
      });

      return {
        id: slot.id,
        code: slot.code,
        name: slot.name,
        storageType: slot.storageType,
        isBlocked: slot.isBlocked,
        isOccupied: slot.contents.length > 0,
        capacities
      };
    });

    const totalSlots = zone.slots.length;

    const capacityUtilization = Object.entries(capacityTotals).map(
      ([unit, values]) => ({
        unit,
        ...values,
        utilizationPercentage:
          values.capacity > 0
            ? Number(((values.used / values.capacity) * 100).toFixed(2))
            : 0
      })
    );

    return {
      zone: {
        id: zone.id,
        code: zone.code,
        name: zone.name,
        warehouse: zone.warehouse
      },
      summary: {
        totalSlots,
        occupiedSlots,
        availableSlots: totalSlots - occupiedSlots,
        blockedSlots,
        slotOccupancyPercentage:
          totalSlots > 0
            ? Number(((occupiedSlots / totalSlots) * 100).toFixed(2))
            : 0
      },
      capacityUtilization,
      slots
    };
  },

  async delete(id: string) {
    const zone = await prisma.zone.findUnique({
      where: { id },
      include: {
        slots: {
          include: {
            contents: {
              where: { releasedAt: null },
              select: { id: true }
            }
          }
        }
      }
    });

    if (!zone) {
      throw new AppError(404, "Zone not found");
    }

    const hasActiveStorage = zone.slots.some(
      (slot) => slot.contents.length > 0
    );

    if (hasActiveStorage) {
      throw new AppError(
        409,
        "Cannot delete this zone because it contains active storage"
      );
    }

    if (zone.slots.length > 0) {
      throw new AppError(
        409,
        "Cannot delete this zone while slots exist. Deactivate the zone to preserve its history."
      );
    }

    await prisma.zone.delete({
      where: { id }
    });

    return { message: "Zone deleted successfully" };
  }
};