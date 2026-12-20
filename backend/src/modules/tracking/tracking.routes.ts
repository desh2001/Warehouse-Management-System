import { Router } from "express";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";
import { trackingController } from "./tracking.controller";

export const trackingRoutes = Router();

trackingRoutes.use(authenticate);

// Search pallet details.
trackingRoutes.get(
  "/pallets/:palletCode",
  requirePermission("tracking.read"),
  trackingController.searchPallet
);

// Current storage location.
trackingRoutes.get(
  "/pallets/:palletCode/location",
  requirePermission("tracking.read"),
  trackingController.getCurrentLocation
);

// Pallet movement history.
trackingRoutes.get(
  "/pallets/:palletCode/movements",
  requirePermission("tracking.read"),
  trackingController.getMovementHistory
);

// Container association.
trackingRoutes.get(
  "/pallets/:palletCode/container",
  requirePermission("tracking.read"),
  trackingController.getContainerAssociation
);