import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/AppError.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details
      }
    });
    return;
  }

  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
    res.status(409).json({
      success: false,
      error: {
        code: "SKU_ALREADY_EXISTS",
        message: "This SKU is already in use",
        details: { sku: "This SKU is already in use" }
      }
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong",
      details: {}
    }
  });
};
