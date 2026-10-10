import { randomUUID } from "crypto";

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "login"
  | "logout"
  | "export"
  | "extract"
  | "generate"
  | "publish";

export type AuditResource =
  | "workspace"
  | "campaign"
  | "property"
  | "lead"
  | "vault"
  | "user"
  | "brand";

export interface AuditRecord {
  id: string;
  actor: string;
  action: AuditAction;
  resource: AuditResource;
  resourceId: string;
  workspaceId?: string;
  details: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  timestamp: number;
}

/**
 * Server-side audit logger. Writes to console in development and can be
 * extended to persist to Firestore / a logging service in production.
 * Integrity: append-only, timestamped records.
 */
export function auditLogger(
  entry: Omit<AuditRecord, "id" | "timestamp">,
): AuditRecord {
  const record: AuditRecord = {
    ...entry,
    id: randomUUID(),
    timestamp: Date.now(),
  };

  if (process.env.NODE_ENV !== "production") {
    console.log(`[audit] ${record.action} ${record.resource}/${record.resourceId} by ${record.actor}`);
  }

  // TODO(production): persist to Firestore `audit-logs/{id}` collection with
  // workspace-scoped rules + immutable retention policy.

  return record;
}
