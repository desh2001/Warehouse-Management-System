
import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";

export const storageTrackingService = {
  async getTrackingHistory(storageId: string) {
    const storage = await prisma.storageUnit.findUnique({
      where: { id: storageId },
      include: {
        contents: {
          where: { releasedAt: null },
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
        },
        movements: {
          orderBy: {
            movedAt: "desc"
          },
          include: {
            fromSlot: true,
            toSlot: true
          }
        }
      }
    });

    if (!storage) {
      throw new AppError(404, "Storage record not found");
    }

    return {
      storage: {
        id: storage.id,
        externalRef: storage.externalRef,
        storageType: storage.storageType,
        status: storage.status
      },
      currentLocation: storage.contents.map((content) => ({
        warehouse: content.slot.zone.warehouse,
        zone: content.slot.zone,
        slot: content.slot
      })),
      movements: storage.movements
    };
  }
};
