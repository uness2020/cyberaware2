import { prisma } from "./prisma";

export type PermissionName =
  | "users:read" | "users:write" | "users:delete"
  | "teams:read" | "teams:write" | "teams:delete"
  | "settings:read" | "settings:write"
  | "reports:read" | "reports:write"
  | "courses:read" | "courses:write" | "courses:delete"
  | "quizzes:read" | "quizzes:write" | "quizzes:delete"
  | "categories:read" | "categories:write" | "categories:delete";

export interface UserWithRole {
  id: string;
  role: { name: string };
}

export async function hasPermission(
  user: UserWithRole,
  permissionName: PermissionName
): Promise<boolean> {
  const role = await prisma.role.findUnique({
    where: { name: user.role.name },
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  });

  if (!role) return false;

  return role.permissions.some((rp) => rp.permission.name === permissionName);
}

export async function hasAnyPermission(
  user: UserWithRole,
  permissionNames: PermissionName[]
): Promise<boolean> {
  const role = await prisma.role.findUnique({
    where: { name: user.role.name },
    include: {
      permissions: {
        include: { permission: true },
      },
    },
  });

  if (!role) return false;

  return role.permissions.some((rp) =>
    permissionNames.includes(rp.permission.name as PermissionName)
  );
}

export async function requirePermission(
  user: UserWithRole,
  permissionName: PermissionName
): Promise<{ allowed: boolean; error?: string }> {
  const allowed = await hasPermission(user, permissionName);
  if (!allowed) {
    return {
      allowed: false,
      error: `Missing permission: ${permissionName}`,
    };
  }
  return { allowed: true };
}

export async function requireAnyPermission(
  user: UserWithRole,
  permissionNames: PermissionName[]
): Promise<{ allowed: boolean; error?: string }> {
  const allowed = await hasAnyPermission(user, permissionNames);
  if (!allowed) {
    return {
      allowed: false,
      error: `Missing permissions: ${permissionNames.join(" or ")}`,
    };
  }
  return { allowed: true };
}
