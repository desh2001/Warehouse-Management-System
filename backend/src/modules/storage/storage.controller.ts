
import { Request, Response, NextFunction } from "express";
import { storageService } from "./storage.service";
import { storageTrackingService } from "./storage.tracking.service";
import {
  storageListSchema,
  uuidParamSchema
} from "./storage.validation";
import { AppError } from "../../shared/errors/app-error";

function validateUuid(value: string): string {
  const result = uuidParamSchema.safeParse(value);

  if (!result.success) {
    throw new AppError(400, "Invalid UUID");
  }

  return result.data;
}

export const storageController = {
  async getErpPallets(
    _req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const data = await storageService.getErpPallets();

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getErpPallet(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const data = await storageService.getErpPallet(
        req.params.erpPalletId as string
      );

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async registerErpPallet(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const erpPalletId = req.params.erpPalletId as string;

      if (!erpPalletId || erpPalletId.length > 150) {
        throw new AppError(400, "Invalid ERP pallet ID");
      }

      const data = await storageService.registerErpPallet(erpPalletId);

      res.status(201).json({
        success: true,
        message: "ERP pallet registered in WMS",
        data
      });
    } catch (error) {
      next(error);
    }
  },

  async findAll(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const parsed = storageListSchema.safeParse(req.query);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const data = await storageService.findAll(parsed.data);

      res.status(200).json({
        success: true,
        ...data
      });
    } catch (error) {
      next(error);
    }
  },

  async findById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const id = validateUuid(req.params.id as string);
      const data = await storageService.findById(id);

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getLocation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const id = validateUuid(req.params.id as string);
      const data = await storageService.getLocation(id);

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getTracking(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const id = validateUuid(req.params.id as string);
      const data =
        await storageTrackingService.getTrackingHistory(id);

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getSlotContents(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slotId = validateUuid(req.params.slotId as string);
      const data = await storageService.getSlotContents(slotId);

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async checkCompatibility(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slotId = validateUuid(req.params.slotId as string);
      const storageId = validateUuid(req.params.storageId as string);

      const data = await storageService.checkCompatibility(
        slotId,
        storageId
      );

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
};
