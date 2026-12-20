import { Router } from "express";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";
import { pickingController } from "./picking.controller";

export const pickingRoutes = Router();

pickingRoutes.use(authenticate);

// Generate picking list for a container.
pickingRoutes.post(
  "/containers",
  requirePermission("picking.create"),
  pickingController.create
);

// List all picking tasks.
pickingRoutes.get(
  "/",
  requirePermission("picking.read"),
  pickingController.findAll
);

// Get one picking task.
pickingRoutes.get(
  "/:id",
  requirePermission("picking.read"),
  pickingController.findById
);

// Confirm that one pallet has been picked.
pickingRoutes.patch(
  "/:id/items/:itemId/pick",
  requirePermission("picking.execute"),
  pickingController.pickItem
);

// Prepare completed picking for ERP reconciliation.
pickingRoutes.post(
  "/:id/prepare-dispatch",
  requirePermission("picking.dispatch"),
  pickingController.prepareDispatch
);