import { Request, Response, NextFunction } from "express";

import { slotService } from "./slot.service";

import {
  createSlotSchema,
  updateSlotSchema,
  configureCapacitySchema,
  listSlotsSchema
} from "./slot.validation";

import { AppError } from "../../shared/errors/app-error";

export const slotController = {
  // CREATE
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = createSlotSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const slot = await slotService.create(
        req.params.zoneId as string,
        validation.data
      );

      res.status(201).json({
        success: true,
        message: "Slot created successfully",
        data: slot
      });
    } catch (error) {
      next(error);
    }
  },

  // LIST
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = listSlotsSchema.safeParse(req.query);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const result = await slotService.findAll(
        req.params.zoneId as string,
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

  // VIEW
  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const slot = await slotService.findById(req.params.id as string);

      res.status(200).json({
        success: true,
        data: slot
      });
    } catch (error) {
      next(error);
    }
  },

  // UPDATE
  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const validation = updateSlotSchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const slot = await slotService.update(
        req.params.id as string,
        validation.data
      );

      res.status(200).json({
        success: true,
        message: "Slot updated successfully",
        data: slot
      });
    } catch (error) {
      next(error);
    }
  },

  // CONFIGURE CAPACITY
  async configureCapacity(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validation = configureCapacitySchema.safeParse(req.body);

      if (!validation.success) {
        throw new AppError(400, validation.error.message);
      }

      const rules = await slotService.configureCapacity(
        req.params.id as string,
        validation.data
      );

      res.status(200).json({
        success: true,
        message: "Slot capacity configured successfully",
        data: rules
      });
    } catch (error) {
      next(error);
    }
  },

  // BLOCK
  async block(req: Request, res: Response, next: NextFunction) {
    try {
      const slot = await slotService.block(req.params.id as string);

      res.status(200).json({
        success: true,
        message: "Slot blocked successfully",
        data: slot
      });
    } catch (error) {
      next(error);
    }
  },

  // UNBLOCK
  async unblock(req: Request, res: Response, next: NextFunction) {
    try {
      const slot = await slotService.unblock(req.params.id as string);

      res.status(200).json({
        success: true,
        message: "Slot unblocked successfully",
        data: slot
      });
    } catch (error) {
      next(error);
    }
  },

  // OCCUPANCY
  async occupancy(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await slotService.getOccupancy(req.params.id as string);

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  },

  // AVAILABLE CAPACITY
  async availableCapacity(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await slotService.getOccupancy(req.params.id as string);

      res.status(200).json({
        success: true,
        data: {
          slot: result.slot,
          isAvailable: result.summary.isAvailable,
          capacity: result.capacity.map((item) => ({
            unit: item.unit,
            available: item.available,
            capacity: item.capacity,
            used: item.used
          }))
        }
      });
    } catch (error) {
      next(error);
    }
  }
};