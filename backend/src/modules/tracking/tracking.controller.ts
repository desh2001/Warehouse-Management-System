import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/app-error";
import { trackingService } from "./tracking.service";
import {
  palletCodeSchema,
  trackingListSchema
} from "./tracking.validation";

class TrackingController {
  async searchPallet(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { palletCode } = palletCodeSchema.parse(req.params);

      const result = await trackingService.searchPallet(palletCode);

      res.status(200).json({
        success: true,
        message: "Pallet details retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getCurrentLocation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { palletCode } = palletCodeSchema.parse(req.params);

      const result = await trackingService.getCurrentLocation(
        palletCode
      );

      res.status(200).json({
        success: true,
        message: "Current pallet location retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getMovementHistory(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { palletCode } = palletCodeSchema.parse(req.params);
      const { page, limit } = trackingListSchema.parse(req.query);

      const result = await trackingService.getMovementHistory(
        palletCode,
        page,
        limit
      );

      res.status(200).json({
        success: true,
        message: "Pallet movement history retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getContainerAssociation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { palletCode } = palletCodeSchema.parse(req.params);

      const result = await trackingService.getContainerAssociation(
        palletCode
      );

      res.status(200).json({
        success: true,
        message: "Container association retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const trackingController = new TrackingController();