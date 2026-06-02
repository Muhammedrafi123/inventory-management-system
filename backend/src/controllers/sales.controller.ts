import type { Request, Response } from "express";
import { SalesService } from "../services/sales.service.js";
import { paginationSchema, parseOrThrow, saleCreateSchema } from "../utils/validation.js";

export class SalesController {
  static async create(req: Request, res: Response) {
    const input = parseOrThrow(saleCreateSchema, req.body);
    const data = await SalesService.record(input);
    res.status(201).json({ success: true, data });
  }

  static async list(req: Request, res: Response) {
    const params = parseOrThrow(paginationSchema.omit({ q: true }), req.query);
    const data = await SalesService.list({ page: params.page || 1, pageSize: params.pageSize || 10 });
    res.json({ success: true, data });
  }
}
