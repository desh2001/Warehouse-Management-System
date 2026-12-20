import { randomUUID } from "crypto";
import { Prisma, StorageStatus, MovementType } from "@prisma/client";
import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";

class PickingService {
  async createPickingList(containerId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const container = await tx.container.findUnique({
        where: { id: containerId }
      });

      if (!container) {
        throw new AppError(404, "Container not found");
      }

      const pallets = await tx.storageUnit.findMany({
        where: {
          containerId,
          status: StorageStatus.IN_STORAGE
        },
        include: {
          contents: {
            where: { releasedAt: null },
            include: {
              slot: {
                include: {
                  zone: {
                    include: { warehouse: true }
                  }
                }
              }
            }
          }
        }
      });

      if (pallets.length === 0) {
        throw new AppError(
          400,
          "No stored pallets are associated with this container"
        );
      }

      const pickingItems = pallets.map((pallet) => {
        if (pallet.contents.length !== 1) {
          throw new AppError(
            400,
            `Pallet ${pallet.externalRef} must have exactly one active slot assignment`
          );
        }

        const content = pallet.contents[0];

        return {
          storageUnitId: pallet.id,
          sourceSlotId: content.slotId,
          palletCode: pallet.externalRef,
          requestedQuantity: content.quantity
        };
      });

      const pickingTask = await tx.pickingTask.create({
        data: {
          pickingCode: `PICK-${Date.now()}-${randomUUID().slice(0, 6)}`,
          containerId,
          createdBy: userId,
          status: "DRAFT",
          items: {
            create: pickingItems
          }
        },
        include: {
          items: {
            include: {
              sourceSlot: {
                include: {
                  zone: {
                    include: { warehouse: true }
                  }
                }
              },
              storageUnit: true
            }
          }
        }
      });

      return pickingTask;
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    });
  }

  async getPickingList(id: string) {
    const task = await prisma.pickingTask.findUnique({
      where: { id },
      include: {
        container: true,
        items: {
          include: {
            storageUnit: true,
            sourceSlot: {
              include: {
                zone: {
                  include: { warehouse: true }
                }
              }
            }
          }
        }
      }
    });

    if (!task) {
      throw new AppError(404, "Picking list not found");
    }

    return task;
  }

  async findAll(page: number, limit: number, status?: string) {
    const skip = (page - 1) * limit;

    const where = status ? {
      status: status as
        | "DRAFT"
        | "IN_PROGRESS"
        | "PICKED"
        | "DISPATCH_PENDING"
        | "DISPATCHED"
        | "CANCELLED"
    } : {};

    const [tasks, total] = await prisma.$transaction([
      prisma.pickingTask.findMany({
        where,
        include: {
          container: true,
          _count: { select: { items: true } }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.pickingTask.count({ where })
    ]);

    return {
      tasks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async pickItem(
    taskId: string,
    itemId: string,
    userId: string,
    notes?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const task = await tx.pickingTask.findUnique({
        where: { id: taskId }
      });

      if (!task) {
        throw new AppError(404, "Picking list not found");
      }

      if (
        task.status === "PICKED" ||
        task.status === "DISPATCH_PENDING" ||
        task.status === "DISPATCHED" ||
        task.status === "CANCELLED"
      ) {
        throw new AppError(400, "This picking list cannot accept more picks");
      }

      const item = await tx.pickingItem.findFirst({
        where: {
          id: itemId,
          pickingTaskId: taskId
        },
        include: {
          storageUnit: true
        }
      });

      if (!item) {
        throw new AppError(404, "Picking item not found");
      }

      if (item.status === "PICKED") {
        throw new AppError(400, "This pallet has already been picked");
      }

      // Lock the source slot before changing its occupancy.
      const lockedSlots = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM slots
        WHERE id = ${item.sourceSlotId}::uuid
        FOR UPDATE
      `;

      if (lockedSlots.length !== 1) {
        throw new AppError(404, "Source slot not found");
      }

      const activeContent = await tx.slotContent.findFirst({
        where: {
          storageUnitId: item.storageUnitId,
          slotId: item.sourceSlotId,
          releasedAt: null
        }
      });

      if (!activeContent) {
        throw new AppError(
          409,
          "Pallet is no longer present in its recorded source slot"
        );
      }

      if (
        Number(activeContent.quantity) !==
        Number(item.requestedQuantity)
      ) {
        throw new AppError(
          409,
          "Pallet quantity changed after the picking list was generated"
        );
      }

      const released = await tx.slotContent.updateMany({
        where: {
          id: activeContent.id,
          releasedAt: null
        },
        data: {
          releasedAt: new Date()
        }
      });

      if (released.count !== 1) {
        throw new AppError(409, "Pallet location changed during picking");
      }

      await tx.storageUnit.update({
        where: { id: item.storageUnitId },
        data: { status: StorageStatus.PICKED }
      });

      await tx.slotMovement.create({
        data: {
          storageUnitId: item.storageUnitId,
          fromSlotId: item.sourceSlotId,
          toSlotId: null,
          userId,
          movementType: MovementType.PICKED,
          reference: task.pickingCode,
          notes: notes ?? "Pallet picked for container dispatch"
        }
      });

      const updatedItem = await tx.pickingItem.update({
        where: { id: item.id },
        data: {
          status: "PICKED",
          pickedQuantity: item.requestedQuantity,
          pickedAt: new Date(),
          notes
        }
      });

      const remainingItems = await tx.pickingItem.count({
        where: {
          pickingTaskId: taskId,
          status: { not: "PICKED" }
        }
      });

      const updatedTask = await tx.pickingTask.update({
        where: { id: taskId },
        data: {
          status: remainingItems === 0 ? "PICKED" : "IN_PROGRESS",
          completedAt: remainingItems === 0 ? new Date() : null
        }
      });

      return {
        item: updatedItem,
        pickingStatus: updatedTask.status,
        remainingItems
      };
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    });
  }

  async prepareDispatch(id: string) {
    return prisma.$transaction(async (tx) => {
      const task = await tx.pickingTask.findUnique({
        where: { id },
        include: { items: true }
      });

      if (!task) {
        throw new AppError(404, "Picking list not found");
      }

      if (task.status !== "PICKED") {
        throw new AppError(
          400,
          "All pallets must be picked before dispatch reconciliation"
        );
      }

      const pendingItems = task.items.filter(
        (item) => item.status !== "PICKED"
      );

      if (pendingItems.length > 0) {
        throw new AppError(400, "Some pallets have not been picked");
      }

      return tx.pickingTask.update({
        where: { id },
        data: { status: "DISPATCH_PENDING" }
      });
    });
  }
}

export const pickingService = new PickingService();