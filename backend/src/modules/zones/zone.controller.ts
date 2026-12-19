import { Request, Response, NextFunction } from "express";
import { zoneService } from "./zone.service";
import {
  createZoneSchema,
  updateZoneSchema,
  listZonesSchema
} from "./zone.validation";
import { AppError } from "../../shared/errors/app-error";

export const zoneController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = createZoneSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const zone = await zoneService.create(
        req.params.warehouseId as string,
        validation.data
      );

      res.status(201).json({
        success: true,
        message: "Zone created successfully",
        data: zone
      });
    } catch (error) {
      next(error);
    }
  },

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = listZonesSchema.safeParse(req.query);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const result = await zoneService.findAll(
        req.params.warehouseId as string,
        validation.data
      );

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  },

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const zone = await zoneService.findById(req.params.id as string);

      res.status(200).json({
        success: true,
        data: zone
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = updateZoneSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const zone = await zoneService.update(
        req.params.id as string,
        validation.data
      );

      res.status(200).json({
        success: true,
        message: "Zone updated successfully",
        data: zone
      });
    } catch (error) {
      next(error);
    }
  },

  async occupancy(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await zoneService.getOccupancy(req.params.id as string);

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await zoneService.delete(req.params.id as string);

      res.status(200).json({
        success: true,
        ...result
      });
    } catch (error) {
      next(error);
    }
  }
};