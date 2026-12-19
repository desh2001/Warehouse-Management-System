import { Request, Response, NextFunction } from "express";
import { warehouseService } from "./warehouse.service";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
  warehouseListSchema
} from "./warehouse.validation";
import { AppError } from "../../shared/errors/app-error";

export class WarehouseController {

  // CREATE
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = createWarehouseSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const warehouse = await warehouseService.create(validation.data);

      res.status(201).json({
        success: true,
        message: "Warehouse created successfully",
        data: warehouse
      });
    } catch (error) {
      next(error);
    }
  }

  // LIST
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = warehouseListSchema.safeParse(req.query);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const result = await warehouseService.findAll(validation.data);

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }

  // GET ONE
  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const warehouse = await warehouseService.findById(req.params.id as string);

      res.status(200).json({
        success: true,
        data: warehouse
      });
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = updateWarehouseSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const warehouse = await warehouseService.update(
        req.params.id as string,
        validation.data
      );

      res.status(200).json({
        success: true,
        message: "Warehouse updated successfully",
        data: warehouse
      });
    } catch (error) {
      next(error);
    }
  }

  // ACTIVATE
  async activate(req: Request, res: Response, next: NextFunction) {
    try {
      const warehouse = await warehouseService.activate(req.params.id as string);

      res.status(200).json({
        success: true,
        message: "Warehouse activated successfully",
        data: warehouse
      });
    } catch (error) {
      next(error);
    }
  }

  // DEACTIVATE
  async deactivate(req: Request, res: Response, next: NextFunction) {
    try {
      const warehouse = await warehouseService.deactivate(req.params.id as string);

      res.status(200).json({
        success: true,
        message: "Warehouse deactivated successfully",
        data: warehouse
      });
    } catch (error) {
      next(error);
    }
  }

  // OCCUPANCY
  async occupancy(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await warehouseService.getOccupancy(req.params.id as string);

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const warehouseController = new WarehouseController();