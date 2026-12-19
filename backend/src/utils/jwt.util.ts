import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface JwtPayload {
  sub: string;
  tokenVersion: number;
}

export function generateAccessToken(
  userId: string,
  tokenVersion: number
): string {
  return jwt.sign(
    {
      tokenVersion
    },
    env.JWT_SECRET,
    {
      subject: userId,
      expiresIn: "15m",
      issuer: "wms-api",
      audience: "wms-client"
    }
  );
}

export function verifyAccessToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: "wms-api",
    audience: "wms-client"
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    typeof decoded.tokenVersion !== "number"
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    sub: decoded.sub,
    tokenVersion: decoded.tokenVersion
  };
}