import { Router } from "express";
import { SummaryController } from "../controllers/summary.controller.js";

export const summaryRouter = Router();

summaryRouter.get("/", SummaryController.get);
