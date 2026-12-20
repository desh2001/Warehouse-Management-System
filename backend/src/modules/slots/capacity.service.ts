
import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";

type CapacityUnit = "COUNT" | "WEIGHT" | "VOLUME";

interface CapacityStatus {
  unit: CapacityUnit;
  maximum: number;
  used: number;
  available: number;
  utilizationPercentage: number;
}

export const capacityService = {
  async getCapacityStatus(slotId: string): Promise<CapacityStatus[]> {
    const slot = await prisma.slot.findUnique({
      where: { id: slotId },
      include: {
        capacityRules: true,
        contents: {
          where: { releasedAt: null },
          include: {
            storageUnit: {
              select: {
                weight: true,
                volume: true
              }
            }
          }
        }
      }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    return slot.capacityRules.map((rule) => {
      let used = 0;

      if (rule.unit === "COUNT") {
        // One active slot-content record represents one stored unit.
        used = slot.contents.length;
      }

      if (rule.unit === "WEIGHT") {
        used = slot.contents.reduce((total, content) => {
          if (content.storageUnit.weight == null) {
            throw new AppError(
              409,
              "Cannot calculate weight: a stored unit has no weight value"
            );
          }

          return total +
            Number(content.storageUnit.weight) * Number(content.quantity);
        }, 0);
      }

      if (rule.unit === "VOLUME") {
        used = slot.contents.reduce((total, content) => {
          if (content.storageUnit.volume == null) {
            throw new AppError(
              409,
              "Cannot calculate volume: a stored unit has no volume value"
            );
          }

          return total +
            Number(content.storageUnit.volume) * Number(content.quantity);
        }, 0);
      }

      const maximum = Number(rule.maxValue);
      const available = Math.max(0, maximum - used);

      return {
        unit: rule.unit as CapacityUnit,
        maximum,
        used,
        available,
        utilizationPercentage:
          maximum > 0 ? Number(((used / maximum) * 100).toFixed(2)) : 0
      };
    });
  },

  async validateCapacity(
    slotId: string,
    incoming: {
      count: number;
      weight: number;
      volume: number;
    }
  ): Promise<void> {
    const statuses = await this.getCapacityStatus(slotId);

    for (const status of statuses) {
      let incomingValue = 0;

      switch (status.unit) {
        case "COUNT":
          incomingValue = incoming.count;
          break;
        case "WEIGHT":
          incomingValue = incoming.weight;
          break;
        case "VOLUME":
          incomingValue = incoming.volume;
          break;
      }

      if (status.used + incomingValue > status.maximum) {
        throw new AppError(
          409,
          `Slot capacity exceeded for ${status.unit}. ` +
          `Available: ${status.available}, Requested: ${incomingValue}`
        );
      }
    }
  }
};
