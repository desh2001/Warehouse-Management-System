import { prisma } from "../../config/database";
import { comparePassword } from "../../utils/password.util";
import { generateAccessToken } from "../../utils/jwt.util";

export class AuthService {

  async login(username: string, password: string) {

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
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

    if (!user || user.status !== "ACTIVE") {
      throw new Error("Invalid username or password");
    }

    const passwordValid = await comparePassword(
      password,
      user.passwordHash
    );

    if (!passwordValid) {
      throw new Error("Invalid username or password");
    }

    const roles = user.roles.map(
      (userRole) => userRole.role.name
    );

    const permissions = [
      ...new Set(
        user.roles.flatMap((userRole) =>
          userRole.role.permissions.map(
            (rolePermission) => rolePermission.permission.name
          )
        )
      )
    ];

    const accessToken = generateAccessToken(
      user.id,
      user.tokenVersion
    );

    return {
      accessToken,
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        roles,
        permissions
      }
    };
  }

  async getProfile(userId: string) {

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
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

    if (!user || user.status !== "ACTIVE") {
      throw new Error("User not found or inactive");
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      status: user.status,
      roles: user.roles.map((item) => item.role.name),
      permissions: [
        ...new Set(
          user.roles.flatMap((item) =>
            item.role.permissions.map(
              (permission) => permission.permission.name
            )
          )
        )
      ],
      createdAt: user.createdAt
    };
  }

  async logout(userId: string) {

    await prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: {
          increment: 1
        }
      }
    });

    return {
      message: "Successfully logged out"
    };
  }
}

export const authService = new AuthService();