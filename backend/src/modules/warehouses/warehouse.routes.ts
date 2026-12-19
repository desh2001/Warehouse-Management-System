import { Router } from "express";
import { warehouseController } from "./warehouse.controller";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";

const router = Router();

// All warehouse routes require login.
router.use(authenticate);

// CREATE
router.post(
  "/",
  requirePermission("warehouse.create"),
  warehouseController.create.bind(warehouseController)
);

// LIST
router.get(
  "/",
  requirePermission("warehouse.read"),
  warehouseController.findAll.bind(warehouseController)
);

// OCCUPANCY
router.get(
  "/:id/occupancy",
  requirePermission("warehouse.read"),
  warehouseController.occupancy.bind(warehouseController)
);

// ACTIVATE
router.patch(
  "/:id/activate",
  requirePermission("warehouse.activate"),
  warehouseController.activate.bind(warehouseController)
);

// DEACTIVATE
router.patch(
  "/:id/deactivate",
  requirePermission("warehouse.deactivate"),
  warehouseController.deactivate.bind(warehouseController)
);

// UPDATE
router.put(
  "/:id",
  requirePermission("warehouse.update"),
  warehouseController.update.bind(warehouseController)
);

// GET ONE
router.get(
  "/:id",
  requirePermission("warehouse.read"),
  warehouseController.findById.bind(warehouseController)
);

export default router;