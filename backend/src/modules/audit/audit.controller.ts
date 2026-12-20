import { Request, Response, NextFunction } from "express";
import { auditService } from "./audit.service";
import {
  auditListSchema,
  auditIdSchema,
  auditUserIdSchema,
  auditEntitySchema,
  erpSyncQuerySchema
} from "./audit.validation";

class AuditController {
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const query = auditListSchema.parse(req.query);
      const result = await auditService.findAll(query);

      res.status(200).json({
        success: true,
        message: "Audit logs retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = auditIdSchema.parse(req.params);
      const result = await auditService.findById(id);

      res.status(200).json({
        success: true,
        message: "Audit log retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async findByUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = auditUserIdSchema.parse(req.params);
      const query = auditListSchema.parse(req.query);

      const result = await auditService.findByUser(
        userId,
        query.page,
        query.limit
      );

      res.status(200).json({
        success: true,
        message: "User activity retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async findByEntity(req: Request, res: Response, next: NextFunction) {
    try {
      const { entityType, entityId } = auditEntitySchema.parse(req.params);
      const query = auditListSchema.parse(req.query);

      const result = await auditService.findByEntity(
        entityType,
        entityId,
        query.page,
        query.limit
      );

      res.status(200).json({
        success: true,
        message: "Entity activity retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await auditService.getSummary();

      res.status(200).json({
        success: true,
        message: "Audit summary retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getErpSyncHistory(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = erpSyncQuerySchema.parse(req.query);

      const result = await auditService.getErpSyncHistory(
        query.page,
        query.limit,
        query.status
      );

      res.status(200).json({
        success: true,
        message: "ERP synchronization history retrieved successfully",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export const auditController = new AuditController();