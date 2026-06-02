import { Router } from "express";
import multer from "multer";
import { ProductsController } from "../controllers/products.controller.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
export const productsRouter = Router();

productsRouter.get("/", ProductsController.list);
productsRouter.post("/", ProductsController.create);
productsRouter.post("/import", upload.single("file"), ProductsController.import);
productsRouter.get("/:id", ProductsController.get);
productsRouter.patch("/:id", ProductsController.update);
productsRouter.delete("/:id", ProductsController.delete);
productsRouter.post("/:id/adjust", ProductsController.adjust);
