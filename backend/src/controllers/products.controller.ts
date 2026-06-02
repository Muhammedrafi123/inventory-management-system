import type { Request, Response } from "express";
import { ProductService } from "../services/product.service.js";
import { CSVImportService } from "../services/csvImport.service.js";
import { paginationSchema, parseOrThrow, productCreateSchema, productUpdateSchema, stockAdjustSchema } from "../utils/validation.js";

export class ProductsController {
  static async list(req: Request, res: Response) {
    const params = parseOrThrow(paginationSchema, req.query);
    const data = await ProductService.list({ page: params.page || 1, pageSize: params.pageSize || 10, q: params.q });
    res.json({ success: true, data });
  }

  static async get(req: Request, res: Response) {
    const data = await ProductService.get(Number(req.params.id));
    res.json({ success: true, data });
  }

  static async create(req: Request, res: Response) {
    const input = parseOrThrow(productCreateSchema, req.body);
    const data = await ProductService.create(input);
    res.status(201).json({ success: true, data });
  }

  static async update(req: Request, res: Response) {
    const input = parseOrThrow(productUpdateSchema, req.body);
    const data = await ProductService.update(Number(req.params.id), input);
    res.json({ success: true, data });
  }

  static async delete(req: Request, res: Response) {
    const data = await ProductService.delete(Number(req.params.id));
    res.json({ success: true, data });
  }

  static async adjust(req: Request, res: Response) {
    const input = parseOrThrow(stockAdjustSchema, req.body);
    const data = await ProductService.adjust(Number(req.params.id), input.delta, input.reason);
    res.json({ success: true, data });
  }

  static async import(req: Request, res: Response) {
    if (!req.file) {
      res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "CSV file is required", details: { file: "CSV file is required" } }
      });
      return;
    }

    const parsed = CSVImportService.parse(req.file.buffer);
    const result = await ProductService.importRows(parsed.rows);
    res.json({
      success: true,
      data: {
        importedCount: result.importedCount,
        failedCount: result.failedCount + parsed.errors.length,
        errors: [...parsed.errors, ...result.errors]
      }
    });
  }
}
