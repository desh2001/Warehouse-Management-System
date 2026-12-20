import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";

class TrackingService {
  // Search pallet using ERP pallet ID or WMS external reference.
  async searchPallet(palletCode: string) {
    const storageUnit = await prisma.storageUnit.findFirst({
      where: {
        OR: [
          { externalRef: palletCode },
          { erpPalletId: palletCode }
        ]
      },
      include: {
        contents: {
          where: {
            releasedAt: null
          },
          include: {
            slot: {
              include: {
                zone: {
                  include: {
                    warehouse: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!storageUnit) {
      throw new AppError(404, "Pallet not found");
    }

    const currentContent = storageUnit.contents[0] ?? null;

    return {
      id: storageUnit.id,
      palletCode: storageUnit.externalRef,
      erpPalletId: storageUnit.erpPalletId,
      itemId: storageUnit.erpItemId,
      orderRef: storageUnit.erpOrderRef,
      customerRef: storageUnit.customerRef,
      storageType: storageUnit.storageType,
      quantity: Number(storageUnit.quantity),
      weight: storageUnit.weight
        ? Number(storageUnit.weight)
        : null,
      volume: storageUnit.volume
        ? Number(storageUnit.volume)
        : null,
      status: storageUnit.status,
      containerId: storageUnit.containerId,

      currentLocation: currentContent
        ? {
            warehouse: currentContent.slot.zone.warehouse.name,
            warehouseCode: currentContent.slot.zone.warehouse.code,
            zone: currentContent.slot.zone.name,
            zoneCode: currentContent.slot.zone.code,
            slot: currentContent.slot.name,
            slotCode: currentContent.slot.code,
            assignedAt: currentContent.assignedAt
          }
        : null
    };
  }

  // Get current storage location.
  async getCurrentLocation(palletCode: string) {
    const pallet = await this.searchPallet(palletCode);

    return {
      palletCode: pallet.palletCode,
      status: pallet.status,
      currentLocation: pallet.currentLocation
    };
  }

  // Get pallet movement history.
  async getMovementHistory(
    palletCode: string,
    page = 1,
    limit = 20
  ) {
    const storageUnit = await prisma.storageUnit.findFirst({
      where: {
        OR: [
          { externalRef: palletCode },
          { erpPalletId: palletCode }
        ]
      },
      select: {
        id: true,
        externalRef: true
      }
    });

    if (!storageUnit) {
      throw new AppError(404, "Pallet not found");
    }

    const skip = (page - 1) * limit;

    const [movements, total] = await prisma.$transaction([
      prisma.slotMovement.findMany({
        where: {
          storageUnitId: storageUnit.id
        },
        include: {
          fromSlot: {
            include: {
              zone: {
                include: {
                  warehouse: true
                }
              }
            }
          },
          toSlot: {
            include: {
              zone: {
                include: {
                  warehouse: true
                }
              }
            }
          }
        },
        orderBy: {
          movedAt: "desc"
        },
        skip,
        take: limit
      }),

      prisma.slotMovement.count({
        where: {
          storageUnitId: storageUnit.id
        }
      })
    ]);

    return {
      palletCode: storageUnit.externalRef,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      movements: movements.map((movement) => ({
        id: movement.id,
        movementType: movement.movementType,
        reference: movement.reference,
        notes: movement.notes,
        movedAt: movement.movedAt,

        from: movement.fromSlot
          ? {
              warehouse: movement.fromSlot.zone.warehouse.name,
              zone: movement.fromSlot.zone.name,
              slot: movement.fromSlot.name
            }
          : null,

        to: movement.toSlot
          ? {
              warehouse: movement.toSlot.zone.warehouse.name,
              zone: movement.toSlot.zone.name,
              slot: movement.toSlot.name
            }
          : null
      }))
    };
  }

  // Get the current container association.
  async getContainerAssociation(palletCode: string) {
    const storageUnit = await prisma.storageUnit.findFirst({
      where: {
        OR: [
          { externalRef: palletCode },
          { erpPalletId: palletCode }
        ]
      },
      select: {
        id: true,
        externalRef: true,
        containerId: true
      }
    });

    if (!storageUnit) {
      throw new AppError(404, "Pallet not found");
    }

    let container = null;

    if (storageUnit.containerId) {
      container = await prisma.container.findUnique({
        where: {
          id: storageUnit.containerId
        },
        select: {
          id: true
        }
      });
    }

    return {
      palletCode: storageUnit.externalRef,
      containerId: storageUnit.containerId,
      container
    };
  }
}

export const trackingService = new TrackingService();