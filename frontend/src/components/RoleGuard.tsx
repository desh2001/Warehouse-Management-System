import { ReactNode } from "react";
import { Navigate } from "react-router-dom";

interface RoleGuardProps {
  userRoles: string[];
  allowedRoles: string[];
  children: ReactNode;
  fallbackPath?: string;
}

export function RoleGuard({
  userRoles,
  allowedRoles,
  children,
  fallbackPath = "/dashboard"
}: RoleGuardProps) {
  const hasAccess =
    userRoles.includes("SUPER_ADMIN") ||
    allowedRoles.some((role) => userRoles.includes(role));

  if (!hasAccess) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
}
