import cors from "cors";
import express from "express";
import { auditLogsRouter } from "./routes/auditLogs.routes.js";
import { productsRouter } from "./routes/products.routes.js";
import { salesRouter } from "./routes/sales.routes.js";
import { summaryRouter } from "./routes/summary.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});

app.use("/api/products", productsRouter);
app.use("/api/sales", salesRouter);
app.use("/api/summary", summaryRouter);
app.use("/api/audit-logs", auditLogsRouter);
app.use(errorHandler);
