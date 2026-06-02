export type ErrorDetails = Record<string, unknown>;

export class AppError extends Error {
  statusCode: number;
  code: string;
  details: ErrorDetails;

  constructor(statusCode: number, code: string, message: string, details: ErrorDetails = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details: ErrorDetails = {}) {
    super(400, "VALIDATION_ERROR", message, details);
  }
}

export class ResourceNotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "RESOURCE_NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string, details: ErrorDetails = {}) {
    super(409, code, message, details);
  }
}

export class InsufficientStockError extends AppError {
  constructor(available: number) {
    super(409, "INSUFFICIENT_STOCK", `Insufficient stock. Available: ${available} units.`, {
      available
    });
  }
}
