import type { Request, Response } from "express";
import { z } from "zod";
import { AuditService } from "../services/audit.service.js";
import { parseOrThrow } from "../utils/validation.js";

const auditQuerySchema = z.object({
  entityType: z.string().optional(),
  action: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10)
});

export class AuditLogsController {
  static async list(req: Request, res: Response) {
    const params = parseOrThrow(auditQuerySchema, req.query);
    const data = await AuditService.list({ ...params, page: params.page || 1, pageSize: params.pageSize || 10 });
    res.json({ success: true, data });
  }
}
