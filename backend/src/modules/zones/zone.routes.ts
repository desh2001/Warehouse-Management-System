import { Router } from "express";
import { zoneController } from "./zone.controller";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";

export const warehouseZoneRoutes = Router({ mergeParams: true });
export const zoneRoutes = Router();

warehouseZoneRoutes.use(authenticate);

warehouseZoneRoutes.post(
  "/",
  requirePermission("zone.create"),
  zoneController.create
);

warehouseZoneRoutes.get(
  "/",
  requirePermission("zone.read"),
  zoneController.findAll
);

zoneRoutes.use(authenticate);

zoneRoutes.get(
  "/:id/occupancy",
  requirePermission("zone.read"),
  zoneController.occupancy
);

zoneRoutes.get(
  "/:id",
  requirePermission("zone.read"),
  zoneController.findById
);

zoneRoutes.put(
  "/:id",
  requirePermission("zone.update"),
  zoneController.update
);

zoneRoutes.delete(
  "/:id",
  requirePermission("zone.delete"),
  zoneController.delete
);