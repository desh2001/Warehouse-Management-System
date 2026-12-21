import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/database";
import { verifyAccessToken } from "../utils/jwt.util";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required"
      });
      return;
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        warehouses: {
          select: { warehouseId: true }
        },
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!user || user.status !== "ACTIVE" || user.tokenVersion !== payload.tokenVersion) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
      return;
    }

    req.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      roles: user.roles.map((r) => r.role.name),
      permissions: [
        ...new Set(
          user.roles.flatMap((r) =>
            r.role.permissions.map((p) => p.permission.name)
          )
        )
      ],
      warehouseIds: user.warehouses.map((w) => w.warehouseId)
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

export function requirePermission(permission: string) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required"
      });
      return;
    }

    if (req.user.roles.includes("SUPER_ADMIN")) {
      next();
      return;
    }

    if (!req.user.permissions.includes(permission)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action"
      });
      return;
    }

    next();
  };
}