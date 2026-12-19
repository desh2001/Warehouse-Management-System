import { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service";

export class AuthController {

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { username, password } = req.body;

      const result = await authService.login(
        username.toLowerCase().trim(),
        password
      );

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: result
      });

    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "Invalid username or password"
      ) {
        res.status(401).json({
          success: false,
          message: error.message
        });
        return;
      }

      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getProfile(req.user!.id);

      res.status(200).json({
        success: true,
        data: user
      });

    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.logout(req.user!.id);

      res.status(200).json({
        success: true,
        message: result.message
      });

    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();