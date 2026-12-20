
import { Router } from "express";

import { authenticate, requirePermission } from "../../middleware/auth.middleware";

import { assignmentController } from "./assignment.controller";

export const assignmentRoutes = Router();

assignmentRoutes.use(authenticate);

// Recommend suitable slots
assignmentRoutes.post(
  "/recommend",
  requirePermission("assignment.recommend"),
  assignmentController.recommend
);

// Confirm selected slot assignment
assignmentRoutes.post(
  "/confirm",
  requirePermission("assignment.confirm"),
  assignmentController.confirm
);

// View assignment history
assignmentRoutes.get(
  "/",
  requirePermission("assignment.read"),
  assignmentController.findAll
);

// View individual assignment
assignmentRoutes.get(
  "/:id",
  requirePermission("assignment.read"),
  assignmentController.findById
);
