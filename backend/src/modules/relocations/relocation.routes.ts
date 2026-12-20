
import { Router } from "express";

import { authenticate, requirePermission } from "../../middleware/auth.middleware";

import { relocationController } from "./relocation.controller";

export const relocationRoutes = Router();

relocationRoutes.use(authenticate);

// Move storage between slots.
relocationRoutes.post(
  "/",
  requirePermission("relocation.create"),
  relocationController.relocate
);

// View relocation history for a storage unit.
relocationRoutes.get(
  "/storage/:storageUnitId",
  requirePermission("relocation.read"),
  relocationController.findByStorageUnit
);

// List all relocations with filters.
relocationRoutes.get(
  "/",
  requirePermission("relocation.read"),
  relocationController.findAll
);
