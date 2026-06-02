import { z } from "zod";
import { ValidationError } from "../errors/AppError.js";

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  q: z.string().trim().optional()
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  sku: z.string().trim().min(1, "SKU is required"),
  description: z.string().trim().optional().nullable(),
  price: z.coerce.number().nonnegative("Price cannot be negative"),
  stockQuantity: z.coerce.number().int().nonnegative("Stock cannot be negative").default(0),
  lowStockThreshold: z.coerce.number().int().nonnegative("Low stock threshold cannot be negative").default(5)
});

export const productUpdateSchema = productCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: "At least one field is required"
});

export const saleCreateSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantitySold: z.coerce.number().int().positive("Quantity must be greater than zero"),
  notes: z.string().trim().optional().nullable()
});

export const stockAdjustSchema = z.object({
  delta: z.coerce.number().int(),
  reason: z.string().trim().min(1, "Reason is required")
});

export function parseOrThrow<T>(schema: z.ZodSchema<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const details = Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join(".") || "form", issue.message])
  );
  throw new ValidationError("Validation failed", details);
}
