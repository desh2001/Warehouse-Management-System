import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authenticate, requirePermission } from "../../middleware/auth.middleware";

export const userRoutes = Router();

userRoutes.use(authenticate);

const createUserSchema = z.object({
  name: z.string().min(1).max(150),
  username: z.string().min(3).max(50),
  password: z.string().min(12).max(128),
  roleIds: z.array(z.string().uuid()).min(1)
});

userRoutes.get("/", requirePermission("user.read"), async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        username: true,
        status: true,
        createdAt: true,
        roles: {
          include: {
            role: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
});

userRoutes.post("/", requirePermission("user.create"), async (req, res, next) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid user input",
        errors: parsed.error.flatten()
      });
      return;
    }

    const { name, password, roleIds } = parsed.data;
    const username = parsed.data.username.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      res.status(409).json({ success: false, message: "Username already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        username,
        passwordHash,
        roles: {
          create: roleIds.map((roleId) => ({ roleId }))
        }
      },
      select: {
        id: true,
        name: true,
        username: true,
        status: true,
        roles: {
          include: {
            role: { select: { id: true, name: true } }
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
});
