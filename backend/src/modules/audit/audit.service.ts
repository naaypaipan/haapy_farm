import type { AuditLogDTO, UserRole } from '@happy-farm/shared';
import { AuditLogModel, type AuditLogDocument } from './audit-log.model.js';

export interface RecordAuditParams {
  userId?: string | null;
  actorName: string;
  actorRole?: UserRole | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export function toAuditLogDTO(doc: AuditLogDocument): AuditLogDTO {
  return {
    id: doc._id.toString(),
    userId: doc.userId ? doc.userId.toString() : null,
    actorName: doc.actorName,
    actorRole: doc.actorRole ?? null,
    action: doc.action,
    entityType: doc.entityType,
    entityId: doc.entityId ?? null,
    summary: doc.summary,
    metadata: doc.metadata,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    await AuditLogModel.create({
      userId: params.userId || null,
      actorName: params.actorName,
      actorRole: params.actorRole ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      summary: params.summary,
      metadata: params.metadata,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err);
  }
}

export async function listAuditLogs(limit = 50): Promise<AuditLogDTO[]> {
  const safeLimit = Math.min(200, Math.max(1, limit));
  const logs = await AuditLogModel.find().sort({ createdAt: -1 }).limit(safeLimit);
  return logs.map(toAuditLogDTO);
}

