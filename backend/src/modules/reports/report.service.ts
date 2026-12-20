import { prisma } from "../../config/database";

class ReportService {
  // Warehouse-by-warehouse occupancy.
  async getWarehouseOccupancy() {
    const warehouses = await prisma.warehouse.findMany({
      include: {
        zones: {
          include: {
            slots: {
              include: {
                contents: {
                  where: {
                    releasedAt: null
                  },
                  select: {
                    id: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        name: "asc"
      }
    });

    return warehouses.map((warehouse) => {
      const slots = warehouse.zones.flatMap(
        (zone) => zone.slots
      );

      const activeSlots = slots.filter(
        (slot) => slot.isActive
      );

      const occupiedSlots = activeSlots.filter(
        (slot) => slot.contents.length > 0
      ).length;

      const blockedSlots = activeSlots.filter(
        (slot) => slot.isBlocked
      ).length;

      const availableSlots = activeSlots.filter(
        (slot) =>
          !slot.isBlocked &&
          slot.contents.length === 0
      ).length;

      return {
        warehouseId: warehouse.id,
        warehouseCode: warehouse.code,
        warehouseName: warehouse.name,
        totalZones: warehouse.zones.length,
        totalSlots: slots.length,
        activeSlots: activeSlots.length,
        occupiedSlots,
        availableEmptySlots: availableSlots,
        blockedSlots,
        occupancyPercentage: activeSlots.length > 0
          ? Number(
              ((occupiedSlots / activeSlots.length) * 100).toFixed(2)
            )
          : 0
      };
    });
  }

  // Movement history report.
  async getMovementHistory(query: {
    page: number;
    limit: number;
    from?: Date;
    to?: Date;
    movementType?: string;
  }) {
    const skip = (query.page - 1) * query.limit;

    const where = {
      ...(query.movementType
        ? { movementType: query.movementType as
            | "RECEIVED"
            | "ASSIGNED"
            | "RELOCATED"
            | "PICKED"
            | "DISPATCHED"
            | "ADJUSTED" }
        : {}),
      ...(query.from || query.to
        ? {
            movedAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {})
            }
          }
        : {})
    };

    const [movements, total] = await prisma.$transaction([
      prisma.slotMovement.findMany({
        where,
        include: {
          storageUnit: true,
          fromSlot: {
            include: {
              zone: {
                include: { warehouse: true }
              }
            }
          },
          toSlot: {
            include: {
              zone: {
                include: { warehouse: true }
              }
            }
          }
        },
        orderBy: {
          movedAt: "desc"
        },
        skip,
        take: query.limit
      }),

      prisma.slotMovement.count({ where })
    ]);

    return {
      movements,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  // Picking and dispatch reconciliation report.
  async getDispatchReconciliation(query: {
    page: number;
    limit: number;
    from?: Date;
    to?: Date;
    status?: string;
  }) {
    const skip = (query.page - 1) * query.limit;

    const where = {
      ...(query.status
        ? {
            status: query.status as
              | "DRAFT"
              | "IN_PROGRESS"
              | "PICKED"
              | "DISPATCH_PENDING"
              | "DISPATCHED"
              | "CANCELLED"
          }
        : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {})
            }
          }
        : {})
    };

    const [tasks, total] = await prisma.$transaction([
      prisma.pickingTask.findMany({
        where,
        include: {
          container: true,
          items: {
            select: {
              id: true,
              palletCode: true,
              status: true,
              pickedQuantity: true,
              requestedQuantity: true
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        },
        skip,
        take: query.limit
      }),

      prisma.pickingTask.count({ where })
    ]);

    return {
      tasks: tasks.map((task) => ({
        id: task.id,
        pickingCode: task.pickingCode,
        containerId: task.containerId,
        status: task.status,
        erpReference: task.erpReference,
        erpStatus: task.erpStatus,
        createdAt: task.createdAt,
        completedAt: task.completedAt,
        dispatchedAt: task.dispatchedAt,
        totalPallets: task.items.length,
        pickedPallets: task.items.filter(
          (item) => item.status === "PICKED"
        ).length,
        items: task.items
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }
}

export const reportService = new ReportService();