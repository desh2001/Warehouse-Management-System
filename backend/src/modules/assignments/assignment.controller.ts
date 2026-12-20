
import { Request, Response, NextFunction } from "express";
import { AppError } from "../../shared/errors/app-error";
import { assignmentService } from "./assignment.service";

import {
  recommendAssignmentSchema,
  confirmAssignmentSchema,
  assignmentListSchema
} from "./assignment.validation";

function getUserId(req: Request): string {
  // Assumes authenticate middleware attaches user.id.
  const userId = (req as Request & {
    user?: { id?: string };
  }).user?.id;

  if (!userId) {
    throw new AppError(401, "Authenticated user ID not found");
  }

  return userId;
}

function validateId(id: string): string {
  const result = require("zod").string().uuid().safeParse(id);

  if (!result.success) {
    throw new AppError(400, "Invalid assignment ID");
  }

  return result.data;
}

export const assignmentController = {

  async recommend(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const parsed = recommendAssignmentSchema.safeParse(req.body);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const data = await assignmentService.recommend(parsed.data);

      res.status(200).json({
        success: true,
        message: "Slot recommendations retrieved",
        data
      });
    } catch (error) {
      next(error);
    }
  },

  async confirm(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const parsed = confirmAssignmentSchema.safeParse(req.body);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const userId = getUserId(req);

      const data = await assignmentService.confirm(
        parsed.data,
        userId
      );

      res.status(201).json({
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
      const parsed = assignmentListSchema.safeParse(req.query);

      if (!parsed.success) {
        throw new AppError(400, parsed.error.message);
      }

      const data = await assignmentService.findAll(parsed.data);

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
      const id = validateId(req.params.id as string);
      const data = await assignmentService.findById(id);

      res.status(200).json({
        success: true,
        data
      });
    } catch (error) {
      next(error);
    }
  }
};
