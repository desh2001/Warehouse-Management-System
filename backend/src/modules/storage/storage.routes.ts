
import { Router } from "express";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";
import { storageController } from "./storage.controller";

export const storageRoutes = Router();

storageRoutes.use(authenticate);

// ERP pallet endpoints
storageRoutes.get(
  "/erp-pallets",
  requirePermission("storage.erp.read"),
  storageController.getErpPallets
);

storageRoutes.get(
  "/erp-pallets/:erpPalletId",
  requirePermission("storage.erp.read"),
  storageController.getErpPallet
);

storageRoutes.post(
  "/erp-pallets/:erpPalletId/register",
  requirePermission("storage.register"),
  storageController.registerErpPallet
);

// WMS storage endpoints
storageRoutes.get(
  "/",
  requirePermission("storage.read"),
  storageController.findAll
);

storageRoutes.get(
  "/:id/tracking",
  requirePermission("storage.tracking.read"),
  storageController.getTracking
);

storageRoutes.get(
  "/:id/location",
  requirePermission("storage.location.read"),
  storageController.getLocation
);

storageRoutes.get(
  "/:id",
  requirePermission("storage.read"),
  storageController.findById
);

// Slot storage endpoints
storageRoutes.get(
  "/slots/:slotId/contents",
  requirePermission("storage.read"),
  storageController.getSlotContents
);

storageRoutes.get(
  "/slots/:slotId/compatibility/:storageId",
  requirePermission("storage.read"),
  storageController.checkCompatibility
);
