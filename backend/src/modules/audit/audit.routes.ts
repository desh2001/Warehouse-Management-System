import { Router } from "express";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";
import { auditController } from "./audit.controller";

export const auditRoutes = Router();

auditRoutes.use(authenticate);

auditRoutes.get(
  "/summary",
  requirePermission("audit.read"),
  auditController.getSummary
);

auditRoutes.get(
  "/erp-sync",
  requirePermission("audit.erp.read"),
  auditController.getErpSyncHistory
);

auditRoutes.get(
  "/users/:userId",
  requirePermission("audit.read"),
  auditController.findByUser
);

auditRoutes.get(
  "/entities/:entityType/:entityId",
  requirePermission("audit.read"),
  auditController.findByEntity
);

auditRoutes.get(
  "/:id",
  requirePermission("audit.read"),
  auditController.findById
);

auditRoutes.get(
  "/",
  requirePermission("audit.read"),
  auditController.findAll
);