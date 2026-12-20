import { Request, Response, NextFunction } from "express";
import { reportService } from "./report.service";
import {
  reportQuerySchema,
  movementReportQuerySchema,
  dispatchReportQuerySchema
} from "./report.validation";

class ReportController {
  async getWarehouseOccupancy(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await reportService.getWarehouseOccupancy();

      res.status(200).json({
        success: true,
        message: "Warehouse occupancy report retrieved successfully",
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
      const query = movementReportQuerySchema.parse(req.query);

      const result = await reportService.getMovementHistory(query);

      res.status(200).json({
        success: true,
        message: "Movement history report retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getDispatchReconciliation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = dispatchReportQuerySchema.parse(req.query);

      const result = await reportService.getDispatchReconciliation(query);

      res.status(200).json({
        success: true,
        message: "Dispatch reconciliation report retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const reportController = new ReportController();