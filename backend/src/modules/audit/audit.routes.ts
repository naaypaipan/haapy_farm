import { Router } from 'express';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import { listAuditLogs } from './audit.service.js';

export const auditRouter = Router();

auditRouter.get('/', requireAuth, requireRoles('OWNER', 'MANAGER'), async (req, res, next) => {
  try {
    const limitParam = Number(req.query.limit ?? 50);
    const logs = await listAuditLogs(Number.isFinite(limitParam) ? limitParam : 50);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
});

