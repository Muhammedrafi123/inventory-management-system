import { Router } from "express";
import { AuditLogsController } from "../controllers/auditLogs.controller.js";

export const auditLogsRouter = Router();

auditLogsRouter.get("/", AuditLogsController.list);
