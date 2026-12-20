import { Request, Response, NextFunction } from "express";
import { AppError } from "../../shared/errors/app-error";
import { pickingService } from "./picking.service";
import {
  createPickingSchema,
  pickItemSchema,
  pickingIdSchema,
  pickingItemParamsSchema,
  pickingListQuerySchema
} from "./picking.validation";

function getUserId(req: Request): string {
  const user = (req as Request & {
    user?: { id: string };
  }).user;

  if (!user?.id) {
    throw new AppError(401, "Authenticated user not found");
  }

  return user.id;
}

class PickingController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPickingSchema.parse(req.body);
      const result = await pickingService.createPickingList(
        data.containerId,
        getUserId(req)
      );

      res.status(201).json({
        success: true,
        message: "Picking list generated successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const query = pickingListQuerySchema.parse(req.query);
      const result = await pickingService.findAll(
        query.page,
        query.limit,
        query.status
      );

      res.status(200).json({
        success: true,
        message: "Picking lists retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = pickingIdSchema.parse(req.params);
      const result = await pickingService.getPickingList(id);

      res.status(200).json({
        success: true,
        message: "Picking list retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async pickItem(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, itemId } = pickingItemParamsSchema.parse(req.params);
      const data = pickItemSchema.parse(req.body);

      const result = await pickingService.pickItem(
        id,
        itemId,
        getUserId(req),
        data.notes
      );

      res.status(200).json({
        success: true,
        message: "Pallet picked successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async prepareDispatch(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = pickingIdSchema.parse(req.params);
      const result = await pickingService.prepareDispatch(id);

      res.status(200).json({
        success: true,
        message: "Picking completed. Ready for ERP dispatch reconciliation.",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const pickingController = new PickingController();