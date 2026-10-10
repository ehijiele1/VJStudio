import type { UserRole } from "@/lib/types";

export type Resource = "workspace" | "campaign" | "lead" | "vault" | "settings" | "users";
export type Action = "read" | "create" | "edit_own" | "edit_all" | "delete_own" | "delete_all" | "manage";

const ROLE_MATRIX: Record<UserRole, Partial<Record<Resource, Action[]>>> = {
  owner: {
    workspace: ["read", "create", "manage"],
    campaign: ["read", "create", "edit_all", "delete_all", "manage"],
    lead: ["read", "create", "edit_all", "delete_all", "manage"],
    vault: ["read", "create", "edit_all", "manage"],
    settings: ["read", "manage"],
    users: ["read", "manage"],
  },
  admin: {
    workspace: ["read", "create"],
    campaign: ["read", "create", "edit_all", "delete_all", "manage"],
    lead: ["read", "create", "edit_all", "delete_all", "manage"],
    vault: ["read", "create", "edit_all", "manage"],
    settings: ["read", "manage"],
    users: ["read"],
  },
  contributor: {
    workspace: ["read"],
    campaign: ["read", "create", "edit_own", "delete_own"],
    lead: ["read", "create", "edit_own"],
    vault: ["read", "create"],
    settings: [],
    users: [],
  },
  viewer: {
    workspace: ["read"],
    campaign: ["read"],
    lead: ["read"],
    vault: ["read"],
    settings: [],
    users: [],
  },
};

export function hasPermission(
  role: UserRole | undefined,
  resource: Resource,
  action: Action,
): boolean {
  if (!role) return false;
  const allowed = ROLE_MATRIX[role][resource];
  if (!allowed) return false;
  if (allowed.includes("manage")) return true;
  return allowed.includes(action);
}

export function canEditResource(
  role: UserRole | undefined,
  action: "edit_own" | "edit_all",
  resource: Resource,
): boolean {
  if (!role) return false;
  const allowed = ROLE_MATRIX[role][resource];
  if (!allowed) return false;
  return allowed.includes("manage") || allowed.includes(action);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Owner",
  admin: "Admin",
  contributor: "Contributor",
  viewer: "Viewer",
};
