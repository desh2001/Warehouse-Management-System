import { Router } from "express";
import { prisma } from "../../config/database";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";

export const roleRoutes = Router();

roleRoutes.use(authenticate);

roleRoutes.get("/", requirePermission("user.read"), async (_req, res, next) => {
  try {
    const roles = await prisma.role.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true
      }
    });
    res.status(200).json({ success: true, data: roles });
  } catch (error) {
    next(error);
  }
});
