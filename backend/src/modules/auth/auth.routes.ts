import { Router, Request, Response, NextFunction } from "express";

import { authController } from "./auth.controller";
import { loginSchema } from "./auth.validation";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

// POST /api/v1/auth/login
router.post(
  "/login",
  (req: Request, res: Response, next: NextFunction) => {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid login details",
        errors: result.error.flatten()
      });
      return;
    }

    req.body = result.data;
    next();
  },
  authController.login.bind(authController)
);

// GET /api/v1/auth/me
router.get(
  "/me",
  authenticate,
  authController.me.bind(authController)
);

// POST /api/v1/auth/logout
router.post(
  "/logout",
  authenticate,
  authController.logout.bind(authController)
);

export default router;