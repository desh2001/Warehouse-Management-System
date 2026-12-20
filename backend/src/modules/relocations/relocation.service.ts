
import {
  Prisma,
  StorageType
} from "@prisma/client";

import { prisma } from "../../config/database";
import { writeAuditLog } from "../../shared/audit/audit-logger";
import { AppError } from "../../shared/errors/app-error";

import {
  CreateRelocationInput,
  RelocationListInput
} from "./relocation.validation";

type Transaction = Prisma.TransactionClient;

function toNumber(value: unknown): number {
  return Number(value ?? 0);
}

function checkCompatibility(
  slotType: StorageType,
  allowedTypes: StorageType[],
  storageType: StorageType
): boolean {
  if (slotType === "MIXED") {
    return allowedTypes.includes(storageType);
  }

  return slotType === storageType;
}

export const relocationService = {

  // Move a storage unit from its current slot to another slot.
  async relocate(data: CreateRelocationInput, userId: string) {
    return prisma.$transaction(async (tx) => {

      // Find the current active assignment.
      const currentContent = await tx.slotContent.findFirst({
        where: {
          storageUnitId: data.storageUnitId,
          releasedAt: null
        },
        include: {
          slot: true,
          storageUnit: true
        }
      });

      if (!currentContent) {
        throw new AppError(
          404,
          "Storage unit has no active slot assignment"
        );
      }

      const sourceSlotId = currentContent.slotId;
      const destinationSlotId = data.destinationSlotId;

      if (sourceSlotId === destinationSlotId) {
        throw new AppError(
          409,
          "Source and destination slots are the same"
        );
      }

      // Lock both slots in a consistent order to reduce deadlocks.
      const slotIds = [sourceSlotId, destinationSlotId].sort();

      const lockedSlots = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM slots
        WHERE id IN (
          ${Prisma.join(slotIds.map(id => Prisma.sql`${id}::uuid`))}
        )
        ORDER BY id
        FOR UPDATE
      `;

      if (lockedSlots.length !== 2) {
        throw new AppError(404, "Source or destination slot not found");
      }

      // Reload both slots after acquiring locks.
      const [sourceSlot, destinationSlot] = await Promise.all([
        tx.slot.findUnique({
          where: { id: sourceSlotId }
        }),
        tx.slot.findUnique({
          where: { id: destinationSlotId },
          include: { capacityRules: true }
        })
      ]);

      if (!sourceSlot || !destinationSlot) {
        throw new AppError(404, "Source or destination slot not found");
      }

      if (!destinationSlot.isActive || destinationSlot.isBlocked) {
        throw new AppError(
          409,
          "Destination slot is inactive or blocked"
        );
      }

      // Check destination storage compatibility.
      if (
        !checkCompatibility(
          destinationSlot.storageType,
          [],
          currentContent.storageUnit.storageType
        )
      ) {
        throw new AppError(
          409,
          "Storage type is not compatible with destination slot"
        );
      }

      // Make sure the item has not acquired another active assignment.
      const activeAssignments = await tx.slotContent.count({
        where: {
          storageUnitId: data.storageUnitId,
          releasedAt: null
        }
      });

      if (activeAssignments !== 1) {
        throw new AppError(
          409,
          "Storage unit has inconsistent active assignments"
        );
      }

      // Check destination capacity.
      const destinationContents = await tx.slotContent.findMany({
        where: {
          slotId: destinationSlotId,
          releasedAt: null
        },
        include: {
          storageUnit: true
        }
      });

      const used = {
        COUNT: destinationContents.length,
        WEIGHT: destinationContents.reduce(
          (total, content) =>
            total +
            toNumber(content.storageUnit.weight) *
            toNumber(content.quantity),
          0
        ),
        VOLUME: destinationContents.reduce(
          (total, content) =>
            total +
            toNumber(content.storageUnit.volume) *
            toNumber(content.quantity),
          0
        )
      };

      const incoming = {
        COUNT: 1,
        WEIGHT:
          toNumber(currentContent.storageUnit.weight) *
          toNumber(currentContent.quantity),
        VOLUME:
          toNumber(currentContent.storageUnit.volume) *
          toNumber(currentContent.quantity)
      };

      for (const rule of destinationSlot.capacityRules) {
        const maximum = toNumber(rule.maxValue);
        const current = used[rule.unit];
        const requested = incoming[rule.unit];

        if (current + requested > maximum) {
          throw new AppError(
            409,
            `Destination ${rule.unit} capacity exceeded. ` +
            `Available: ${Math.max(0, maximum - current)}, ` +
            `Required: ${requested}`
          );
        }
      }

      // Release the previous location.
      const released = await tx.slotContent.updateMany({
        where: {
          id: currentContent.id,
          releasedAt: null
        },
        data: {
          releasedAt: new Date()
        }
      });

      if (released.count !== 1) {
        throw new AppError(
          409,
          "Source assignment changed. Please retry relocation"
        );
      }

      // Create the new active location.
      const newContent = await tx.slotContent.create({
        data: {
          slotId: destinationSlotId,
          storageUnitId: data.storageUnitId,
          quantity: currentContent.quantity
        }
      });

      // Preserve movement history.
      const movement = await tx.slotMovement.create({
        data: {
          storageUnitId: data.storageUnitId,
          fromSlotId: sourceSlotId,
          toSlotId: destinationSlotId,
          userId,
          movementType: "RELOCATED",
          reference: currentContent.storageUnit.externalRef,
          notes: `Reason: ${data.reason}${
            data.notes ? ` | Notes: ${data.notes}` : ""
          }`
        }
      });

      await writeAuditLog({
        userId,
        action: "RELOCATE",
        entityType: "STORAGE_UNIT",
        entityId: currentContent.storageUnitId,
        description: `Pallet relocated from ${currentContent.slot.code} to ${destinationSlot.code}`,
        oldValues: {
          slotId: currentContent.slot.id,
          slotCode: currentContent.slot.code
        },
        newValues: {
          slotId: destinationSlot.id,
          slotCode: destinationSlot.code,
          reason: data.reason
        }
      }, tx);

      return {
        message: "Storage unit relocated successfully",
        storageUnitId: data.storageUnitId,
        source: {
          slotId: sourceSlotId,
          slotCode: sourceSlot.code
        },
        destination: {
          slotId: destinationSlotId,
          slotCode: destinationSlot.code
        },
        reason: data.reason,
        newAssignment: newContent,
        movement
      };

    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    });
  },

  // List relocation history.
  async findAll(query: RelocationListInput) {
    const where: Prisma.SlotMovementWhereInput = {
      movementType: "RELOCATED",
      ...(query.storageUnitId
        ? { storageUnitId: query.storageUnitId }
        : {}),
      ...(query.sourceSlotId
        ? { fromSlotId: query.sourceSlotId }
        : {}),
      ...(query.destinationSlotId
        ? { toSlotId: query.destinationSlotId }
        : {})
    };

    const [records, total] = await prisma.$transaction([
      prisma.slotMovement.findMany({
        where,
        include: {
          storageUnit: true,
          fromSlot: true,
          toSlot: true
        },
        orderBy: {
          movedAt: "desc"
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      prisma.slotMovement.count({ where })
    ]);

    return {
      records,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  },

  // View one storage unit's relocation history.
  async findByStorageUnit(storageUnitId: string) {
    const storage = await prisma.storageUnit.findUnique({
      where: { id: storageUnitId }
    });

    if (!storage) {
      throw new AppError(404, "Storage unit not found");
    }

    return prisma.slotMovement.findMany({
      where: {
        storageUnitId,
        movementType: "RELOCATED"
      },
      include: {
        fromSlot: true,
        toSlot: true
      },
      orderBy: {
        movedAt: "desc"
      }
    });
  }
};
