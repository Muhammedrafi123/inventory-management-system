import { Router } from "express";
import { SalesController } from "../controllers/sales.controller.js";

export const salesRouter = Router();

salesRouter.get("/", SalesController.list);
salesRouter.post("/", SalesController.create);
