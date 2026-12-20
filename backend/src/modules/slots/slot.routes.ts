import { Router } from "express";

import { slotController } from "./slot.controller";

import { authenticate, requirePermission } from "../../middleware/auth.middleware";

// Routes under a Zone
export const zoneSlotRoutes = Router({ mergeParams: true });

// Individual Slot routes
export const slotRoutes = Router();

// Authentication
zoneSlotRoutes.use(authenticate);
slotRoutes.use(authenticate);

// CREATE SLOT
zoneSlotRoutes.post(
  "/",
  requirePermission("slot.create"),
  slotController.create
);

// LIST SLOTS
zoneSlotRoutes.get(
  "/",
  requirePermission("slot.read"),
  slotController.findAll
);

// VIEW OCCUPANCY
slotRoutes.get(
  "/:id/occupancy",
  requirePermission("slot.read"),
  slotController.occupancy
);

// VIEW AVAILABLE CAPACITY
slotRoutes.get(
  "/:id/available-capacity",
  requirePermission("slot.read"),
  slotController.availableCapacity
);

// CONFIGURE CAPACITY
slotRoutes.put(
  "/:id/capacity",
  requirePermission("slot.capacity.update"),
  slotController.configureCapacity
);

// BLOCK SLOT
slotRoutes.patch(
  "/:id/block",
  requirePermission("slot.block"),
  slotController.block
);

// UNBLOCK SLOT
slotRoutes.patch(
  "/:id/unblock",
  requirePermission("slot.unblock"),
  slotController.unblock
);

// VIEW SLOT
slotRoutes.get(
  "/:id",
  requirePermission("slot.read"),
  slotController.findById
);

// UPDATE SLOT
slotRoutes.put(
  "/:id",
  requirePermission("slot.update"),
  slotController.update
);