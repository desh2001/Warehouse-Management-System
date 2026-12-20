
import { Prisma, StorageType } from "@prisma/client";
import { prisma } from "../../config/database";
import { AppError } from "../../shared/errors/app-error";
import { StorageListInput } from "./storage.validation";
import { validateStorageCompatibility } from "./storage.compatibility";
import { erpPalletService } from "../../integrations/erp/erp.pallet.service";
import { mapErpPallet } from "../../integrations/erp/erp.mapper";

export const storageService = {
  // Read pallet information from ERP.
  async getErpPallets() {
    return erpPalletService.findAll();
  },

  async getErpPallet(id: string) {
    return erpPalletService.findById(id);
  },

  // Create or update the WMS operational record.
  async registerErpPallet(erpPalletId: string) {
    const pallet = await erpPalletService.findById(erpPalletId);
    const mapped = mapErpPallet(pallet);

    if (
      !Number.isFinite(mapped.quantity) ||
      mapped.quantity <= 0 ||
      !Number.isFinite(mapped.weight) ||
      mapped.weight < 0 ||
      !Number.isFinite(mapped.volume) ||
      mapped.volume < 0
    ) {
      throw new AppError(
        422,
        "ERP pallet contains invalid quantity, weight or volume"
      );
    }

    return prisma.storageUnit.upsert({
      where: {
        externalRef: mapped.externalRef
      },
      create: {
        ...mapped,
        status: "RECEIVED"
      },
      update: {
        erpPalletId: mapped.erpPalletId,
        erpItemId: mapped.erpItemId,
        erpOrderRef: mapped.erpOrderRef,
        customerRef: mapped.customerRef,
        quantity: mapped.quantity,
        weight: mapped.weight,
        volume: mapped.volume
      }
    });
  },

  // List WMS storage records.
  async findAll(query: StorageListInput) {
    const { page, limit, search, storageType, status } = query;

    const where: Prisma.StorageUnitWhereInput = {
      ...(storageType ? { storageType } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              {
                externalRef: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                erpPalletId: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                erpItemId: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                erpOrderRef: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                customerRef: {
                  contains: search,
                  mode: "insensitive"
                }
              }
            ]
          }
        : {})
    };

    const [records, total] = await prisma.$transaction([
      prisma.storageUnit.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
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
          }
        }
      }),
      prisma.storageUnit.count({ where })
    ]);

    return {
      records,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  // View one storage record.
  async findById(id: string) {
    const record = await prisma.storageUnit.findUnique({
      where: { id },
      include: {
        container: true,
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
        }
      }
    });

    if (!record) {
      throw new AppError(404, "Storage record not found");
    }

    return record;
  },

  // View current location of a storage unit.
  async getLocation(id: string) {
    const record = await prisma.storageUnit.findUnique({
      where: { id },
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
        }
      }
    });

    if (!record) {
      throw new AppError(404, "Storage record not found");
    }

    return record.contents.map((content) => ({
      quantity: content.quantity,
      assignedAt: content.assignedAt,
      warehouse: content.slot.zone.warehouse,
      zone: content.slot.zone,
      slot: content.slot
    }));
  },

  // View all currently stored items in a slot.
  async getSlotContents(slotId: string) {
    const slot = await prisma.slot.findUnique({
      where: { id: slotId },
      include: {
        contents: {
          where: { releasedAt: null },
          include: {
            storageUnit: true
          }
        }
      }
    });

    if (!slot) {
      throw new AppError(404, "Slot not found");
    }

    return {
      slot: {
        id: slot.id,
        code: slot.code,
        name: slot.name,
        storageType: slot.storageType
      },
      contents: slot.contents
    };
  },

  // Check whether a storage unit is compatible with a slot.
  async checkCompatibility(slotId: string, storageId: string) {
    const [slot, storage] = await Promise.all([
      prisma.slot.findUnique({
        where: { id: slotId }
      }),
      prisma.storageUnit.findUnique({
        where: { id: storageId }
      })
    ]);

    if (!slot || !storage) {
      throw new AppError(404, "Slot or storage record not found");
    }

    if (!slot.isActive || slot.isBlocked) {
      throw new AppError(409, "Slot is inactive or blocked");
    }

    validateStorageCompatibility(
      {
        ...slot,
        allowedStorageTypes: (slot as { allowedStorageTypes?: StorageType[] }).allowedStorageTypes ?? []
      },
      storage.storageType
    );

    return {
      compatible: true,
      slotId,
      storageId,
      message: "Storage type is compatible with this slot"
    };
  }
};
