import { Router } from "express";
import { authenticate , requirePermission } from "../../middleware/auth.middleware";
import { reportController } from "./report.controller";

export const reportRoutes = Router();

reportRoutes.use(authenticate);

reportRoutes.get(
  "/warehouse-occupancy",
  requirePermission("report.read"),
  reportController.getWarehouseOccupancy
);

reportRoutes.get(
  "/movement-history",
  requirePermission("report.read"),
  reportController.getMovementHistory
);

reportRoutes.get(
  "/dispatch-reconciliation",
  requirePermission("report.read"),
  reportController.getDispatchReconciliation
);