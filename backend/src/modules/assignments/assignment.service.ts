
import {
  Prisma,
  StorageType
} from "@prisma/client";

import { prisma } from "../../config/database";
import { writeAuditLog } from "../../shared/audit/audit-logger";
import { AppError } from "../../shared/errors/app-error";

import {
  ConfirmAssignmentInput,
  RecommendAssignmentInput,
  AssignmentListInput
} from "./assignment.validation";

type DbClient = Prisma.TransactionClient;

function number(value: unknown): number {
  return Number(value ?? 0);
}

async function getStorageUnit(
  storageUnitId: string,
  db: DbClient | typeof prisma = prisma
) {
  const storage = await db.storageUnit.findUnique({
    where: { id: storageUnitId }
  });

  if (!storage) {
    throw new AppError(404, "Storage unit not found");
  }

  return storage;
}

async function getSlotUsage(
  slotId: string,
  db: DbClient | typeof prisma = prisma
) {
  const contents = await db.slotContent.findMany({
    where: {
      slotId,
      releasedAt: null
    },
    include: {
      storageUnit: true
    }
  });

  return {
    count: contents.length,
    weight: contents.reduce(
      (sum, item) =>
        sum +
        number(item.storageUnit.weight) *
        number(item.quantity),
      0
    ),
    volume: contents.reduce(
      (sum, item) =>
        sum +
        number(item.storageUnit.volume) *
        number(item.quantity),
      0
    )
  };
}

async function checkCapacity(
  slotId: string,
  storage: {
    weight: unknown;
    volume: unknown;
  },
  db: DbClient | typeof prisma = prisma
) {
  const rules = await db.slotCapacityRule.findMany({
    where: { slotId }
  });

  const used = await getSlotUsage(slotId, db);

  const incoming = {
    COUNT: 1,
    WEIGHT: number(storage.weight),
    VOLUME: number(storage.volume)
  };

  const available: Record<string, number> = {};

  for (const rule of rules) {
    const maximum = number(rule.maxValue);
    const current = used[rule.unit.toLowerCase() as
      keyof typeof used];

    const remaining = maximum - current;

    available[rule.unit] = remaining;

    if (current + incoming[rule.unit] > maximum) {
      return {
        valid: false,
        available,
        reason: `${rule.unit} capacity exceeded`
      };
    }
  }

  return {
    valid: true,
    available,
    reason: "Capacity available"
  };
}

function isCompatible(
  slotType: StorageType,
  allowedTypes: StorageType[],
  incomingType: StorageType
): boolean {
  if (slotType === "MIXED") {
    return allowedTypes.includes(incomingType);
  }

  return slotType === incomingType;
}

export const assignmentService = {

  // 1. Recommend suitable slots
  async recommend(data: RecommendAssignmentInput) {
    const storage = await getStorageUnit(data.storageUnitId);

    const activeAssignment = await prisma.slotContent.findFirst({
      where: {
        storageUnitId: storage.id,
        releasedAt: null
      }
    });

    if (activeAssignment) {
      throw new AppError(
        409,
        "Storage unit already has an active slot assignment"
      );
    }

    const slots = await prisma.slot.findMany({
      where: {
        isActive: true,
        isBlocked: false,
        ...(data.zoneId ? { zoneId: data.zoneId } : {}),
        ...(data.warehouseId
          ? { zone: { warehouseId: data.warehouseId } }
          : {})
      },
      include: {
        zone: {
          include: {
            warehouse: true
          }
        },
        capacityRules: true
      }
    });

    const recommendations = [];

    for (const slot of slots) {
      if (
        !isCompatible(
          slot.storageType,
          [],
          storage.storageType
        )
      ) {
        continue;
      }

      const capacity = await checkCapacity(slot.id, storage);

      if (!capacity.valid) {
        continue;
      }

      const reasons: string[] = [
        "Storage type compatible",
        "Capacity available",
        "Slot active and not blocked"
      ];

      let score = 50;

      // Prefer matching order
      if (
        storage.erpOrderRef &&
        storage.erpOrderRef.length > 0
      ) {
        score += 15;
        reasons.push("Storage order reference available");
      }

      // Prefer matching customer
      if (
        storage.customerRef &&
        storage.customerRef.length > 0
      ) {
        score += 10;
        reasons.push("Customer reference available");
      }

      recommendations.push({
        slotId: slot.id,
        slotCode: slot.code,
        slotName: slot.name,
        warehouseName: slot.zone.warehouse.name,
        zoneName: slot.zone.name,
        score,
        availableCapacity: capacity.available,
        reason: reasons
      });
    }

    return recommendations.sort(
      (a, b) => b.score - a.score
    );
  },

  // 2. Confirm assignment
  async confirm(
    data: ConfirmAssignmentInput,
    userId: string
  ) {
    return prisma.$transaction(async (tx) => {

      const storage = await getStorageUnit(
        data.storageUnitId,
        tx
      );

      // Lock the slot row to serialize assignments
      // targeting the same slot.
      const lockedSlots = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        SELECT id
        FROM slots
        WHERE id = ${data.slotId}::uuid
        FOR UPDATE
      `;

      if (lockedSlots.length === 0) {
        throw new AppError(404, "Slot not found");
      }

      const slot = await tx.slot.findUnique({
        where: { id: data.slotId },
        include: {
          capacityRules: true
        }
      });

      if (!slot) {
        throw new AppError(404, "Slot not found");
      }

      if (!slot.isActive || slot.isBlocked) {
        throw new AppError(
          409,
          "Slot is inactive or blocked"
        );
      }

      if (
        !isCompatible(
          slot.storageType,
          [],
          storage.storageType
        )
      ) {
        throw new AppError(
          409,
          "Storage type is not compatible with this slot"
        );
      }

      const existing = await tx.slotContent.findFirst({
        where: {
          storageUnitId: storage.id,
          releasedAt: null
        }
      });

      if (existing) {
        throw new AppError(
          409,
          "Storage unit is already assigned to a slot"
        );
      }

      const capacity = await checkCapacity(
        slot.id,
        storage,
        tx
      );

      if (!capacity.valid) {
        throw new AppError(
          409,
          capacity.reason
        );
      }

      const quantity = data.quantity ?? 1;

      // Create current slot assignment
      const content = await tx.slotContent.create({
        data: {
          slotId: slot.id,
          storageUnitId: storage.id,
          quantity
        }
      });

      // Save assignment history
      const assignment = await tx.assignmentLog.create({
        data: {
          storageUnitId: storage.id,
          slotId: slot.id,
          userId,
          status: "CONFIRMED",
          score: 100,
          reason: "Manual assignment confirmation",
          notes: data.notes
        }
      });

      await writeAuditLog({
        userId,
        action: "ASSIGN",
        entityType: "STORAGE_UNIT",
        entityId: storage.id,
        description: `Pallet ${storage.externalRef} assigned to slot ${slot.code}`,
        newValues: {
          slotId: slot.id,
          slotCode: slot.code,
          status: "IN_STORAGE"
        }
      }, tx);

      // Save movement history
      await tx.slotMovement.create({
        data: {
          storageUnitId: storage.id,
          fromSlotId: null,
          toSlotId: slot.id,
          userId,
          movementType: "ASSIGNED",
          reference: storage.externalRef,
          notes: data.notes
        }
      });

      await tx.storageUnit.update({
        where: { id: storage.id },
        data: {
          status: "IN_STORAGE"
        }
      });

      return {
        message: "Storage assignment confirmed",
        assignment,
        content
      };
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    });
  },

  // 3. View assignment history
  async findAll(query: AssignmentListInput) {
    const where: Prisma.AssignmentLogWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.storageUnitId
        ? { storageUnitId: query.storageUnitId }
        : {}),
      ...(query.slotId ? { slotId: query.slotId } : {})
    };

    const [records, total] = await prisma.$transaction([
      prisma.assignmentLog.findMany({
        where,
        include: {
          storageUnit: true,
          slot: {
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
          assignedAt: "desc"
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),

      prisma.assignmentLog.count({ where })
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

  // 4. View one assignment
  async findById(id: string) {
    const record = await prisma.assignmentLog.findUnique({
      where: { id },
      include: {
        storageUnit: true,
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
    });

    if (!record) {
      throw new AppError(404, "Assignment not found");
    }

    return record;
  }
};
