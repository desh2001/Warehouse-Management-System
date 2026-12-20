import { Router } from "express";
import { authenticate , requirePermission } from "../../middleware/auth.middleware";
import { dashboardController } from "./dashboard.controller";

export const dashboardRoutes = Router();

dashboardRoutes.use(authenticate);

dashboardRoutes.get(
  "/overview",
  requirePermission("dashboard.read"),
  dashboardController.getOverview
);

dashboardRoutes.get(
  "/storage-summary",
  requirePermission("dashboard.read"),
  dashboardController.getStorageSummary
);

dashboardRoutes.get(
  "/recent-movements",
  requirePermission("dashboard.read"),
  dashboardController.getRecentMovements
);

dashboardRoutes.get(
  "/pending-assignments",
  requirePermission("dashboard.read"),
  dashboardController.getPendingAssignments
);

dashboardRoutes.get(
  "/dispatch-status",
  requirePermission("dashboard.read"),
  dashboardController.getDispatchStatus
);