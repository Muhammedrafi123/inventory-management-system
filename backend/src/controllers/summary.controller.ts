import type { Request, Response } from "express";
import { SummaryService } from "../services/summary.service.js";

export class SummaryController {
  static async get(_req: Request, res: Response) {
    const data = await SummaryService.get();
    res.json({ success: true, data });
  }
}
