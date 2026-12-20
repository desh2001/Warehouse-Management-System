import { Request, Response, NextFunction } from "express";
import { dashboardService } from "./dashboard.service";
import { paginationSchema } from "./dashboard.validation";

class DashboardController {
  async getOverview(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await dashboardService.getOverview();

      res.status(200).json({
        success: true,
        message: "Dashboard overview retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getStorageSummary(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await dashboardService.getStorageSummary();

      res.status(200).json({
        success: true,
        message: "Storage summary retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getRecentMovements(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = paginationSchema.parse(req.query);

      const result = await dashboardService.getRecentMovements(
        query.limit
      );

      res.status(200).json({
        success: true,
        message: "Recent movements retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getPendingAssignments(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = paginationSchema.parse(req.query);

      const result = await dashboardService.getPendingAssignments(
        query.page,
        query.limit
      );

      res.status(200).json({
        success: true,
        message: "Pending assignments retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getDispatchStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await dashboardService.getDispatchStatus();

      res.status(200).json({
        success: true,
        message: "Dispatch status retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const dashboardController = new DashboardController();