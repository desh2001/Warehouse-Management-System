
import { StorageType } from "@prisma/client";
import { AppError } from "../../shared/errors/app-error";

interface CompatibilitySlot {
  storageType: StorageType;
  allowedStorageTypes: StorageType[];
}

export function validateStorageCompatibility(
  slot: CompatibilitySlot,
  incomingType: StorageType
): void {
  if (slot.storageType === "MIXED") {
    if (!slot.allowedStorageTypes.includes(incomingType)) {
      throw new AppError(
        409,
        `${incomingType} is not allowed in this mixed slot`
      );
    }

    return;
  }

  if (slot.storageType !== incomingType) {
    throw new AppError(
      409,
      `This slot only accepts ${slot.storageType} storage`
    );
  }
}
