import { AuditLog } from '../models/AuditLog.js';

/**
 * Record a security/audit event without ever throwing or logging sensitive secrets.
 */
export async function logAudit({
  ownerId = null,
  action,
  resourceType = 'system',
  resourceId = null,
  req = null,
  metadata = {},
}) {
  try {
    await AuditLog.create({
      ownerId,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      ipAddress: req?.ip || '',
      userAgent: req?.get?.('user-agent')?.slice(0, 250) || '',
      metadata,
    });
  } catch {
    // Audit logging should never crash the primary request flow
  }
}
