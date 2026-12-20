
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { AppError } from "../../shared/errors/app-error";
import { relocationService } from "./relocation.service";

import {
  createRelocationSchema,
  relocationListSchema
} from "./relocation.validation";

function getUserId(req: Request): string {
  const userId = (req as Request & {
    user?: { id?: string };
  }).user?.id;

  if (!userId) {
    throw new AppError(401, "Authenticated user ID not found");
  }

  return userId;
}

export const relocationController = {

  async relocate(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const parsed = createRelocationSchema.safeParse(req.body);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const data = await relocationService.relocate(
        parsed.data,
        getUserId(req)
      );

      res.status(200).json({
        success: true,
        ...data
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
      const parsed = relocationListSchema.safeParse(req.query);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const data = await relocationService.findAll(parsed.data);

      res.status(200).json({
        success: true,
        ...data
      });
    } catch (error) {
      next(error);
    }
  },

  async findByStorageUnit(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const parsed = z.string().uuid().safeParse(
        req.params.storageUnitId
      );

      if (!parsed.success) {
        throw new AppError(400, "Invalid storage unit ID");
      }

      const data = await relocationService.findByStorageUnit(
        parsed.data
      );

      res.status(200).json({
        success: true,
        data
      });
    } catch (error) {
      next(error);
    }
  }
};
