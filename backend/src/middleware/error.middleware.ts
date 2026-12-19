import { Request, Response, NextFunction } from "express";
import { logger } from "../config/logger";
import { AppError } from "../shared/errors/app-error";

export function errorMiddleware(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
    return;
  }

  logger.error(error);

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
}