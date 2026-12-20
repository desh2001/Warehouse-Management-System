import { prisma } from "../../config/database";

class DashboardService {
  private async getSlotCapacityStatus() {
    const slots = await prisma.slot.findMany({
      where: {
        isActive: true
      },
      include: {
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

    let occupiedSlots = 0;
    let availableSlots = 0;
    let blockedSlots = 0;

    for (const slot of slots) {
      const contents = slot.contents;

      if (contents.length > 0) {
        occupiedSlots++;
      }

      if (slot.isBlocked) {
        blockedSlots++;
        continue;
      }

      let hasCapacity = true;

      for (const rule of slot.capacityRules) {
        const maxValue = Number(rule.maxValue);
        let used = 0;

        switch (rule.unit) {
          case "COUNT":
            used = contents.length;
            break;

          case "WEIGHT":
            used = contents.reduce(
              (total, content) =>
                total +
                Number(content.storageUnit.weight ?? 0) *
                Number(content.quantity),
              0
            );
            break;

          case "VOLUME":
            used = contents.reduce(
              (total, content) =>
                total +
                Number(content.storageUnit.volume ?? 0) *
                Number(content.quantity),
              0
            );
            break;
        }

        if (used >= maxValue) {
          hasCapacity = false;
          break;
        }
      }

      if (hasCapacity) {
        availableSlots++;
      }
    }

    return {
      totalActiveSlots: slots.length,
      occupiedSlots,
      availableSlots,
      blockedSlots,
      occupancyPercentage: slots.length > 0
        ? Number(((occupiedSlots / slots.length) * 100).toFixed(2))
        : 0
    };
  }

  async getOverview() {
    const [
      totalWarehouses,
      totalZones,
      totalSlots,
      palletCount,
      boxCount,
      pendingAssignments,
      slotStatus,
      dispatchGroups
    ] = await Promise.all([
      prisma.warehouse.count(),
      prisma.zone.count(),
      prisma.slot.count(),

      prisma.storageUnit.count({
        where: {
          storageType: "PALLET"
        }
      }),

      prisma.storageUnit.count({
        where: {
          storageType: "BOX"
        }
      }),

      prisma.assignmentLog.count({
        where: {
          status: "PENDING"
        }
      }),

      this.getSlotCapacityStatus(),

      prisma.pickingTask.groupBy({
        by: ["status"],
        _count: {
          id: true
        }
      })
    ]);

    const dispatchStatus = Object.fromEntries(
      dispatchGroups.map((group) => [
        group.status,
        group._count.id
      ])
    );

    return {
      warehouses: {
        total: totalWarehouses
      },

      zones: {
        total: totalZones
      },

      slots: {
        total: totalSlots,
        active: slotStatus.totalActiveSlots,
        occupied: slotStatus.occupiedSlots,
        available: slotStatus.availableSlots,
        blocked: slotStatus.blockedSlots,
        occupancyPercentage: slotStatus.occupancyPercentage
      },

      storage: {
        pallets: palletCount,
        boxes: boxCount
      },

      assignments: {
        pending: pendingAssignments
      },

      dispatch: {
        reconciliation: dispatchStatus
      },

      generatedAt: new Date()
    };
  }

  async getStorageSummary() {
    const [pallets, boxes, other] = await Promise.all([
      prisma.storageUnit.count({
        where: { storageType: "PALLET" }
      }),
      prisma.storageUnit.count({
        where: { storageType: "BOX" }
      }),
      prisma.storageUnit.count({
        where: {
          storageType: {
            notIn: ["PALLET", "BOX"]
          }
        }
      })
    ]);

    return {
      pallets,
      boxes,
      other,
      total: pallets + boxes + other
    };
  }

  async getRecentMovements(limit = 10) {
    return prisma.slotMovement.findMany({
      take: limit,
      orderBy: {
        movedAt: "desc"
      },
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
      }
    });
  }

  async getPendingAssignments(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const where = {
      status: "PENDING" as const
    };

    const [assignments, total] = await prisma.$transaction([
      prisma.assignmentLog.findMany({
        where,
        include: {
          storageUnit: true,
          slot: {
            include: {
              zone: {
                include: { warehouse: true }
              }
            }
          }
        },
        orderBy: {
          assignedAt: "desc"
        },
        skip,
        take: limit
      }),

      prisma.assignmentLog.count({ where })
    ]);

    return {
      assignments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getDispatchStatus() {
    const groups = await prisma.pickingTask.groupBy({
      by: ["status"],
      _count: {
        id: true
      }
    });

    const result: Record<string, number> = {};

    for (const group of groups) {
      result[group.status] = group._count.id;
    }

    return {
      total: groups.reduce(
        (sum, group) => sum + group._count.id,
        0
      ),
      statuses: result
    };
  }
}

export const dashboardService = new DashboardService();