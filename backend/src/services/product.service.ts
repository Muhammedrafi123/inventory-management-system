import { prisma } from "../db.js";
import { ConflictError, ResourceNotFoundError, ValidationError } from "../errors/AppError.js";
import { AuditService } from "./audit.service.js";

type ProductInput = {
  name: string;
  sku: string;
  description?: string | null;
  price: number;
  stockQuantity?: number;
  lowStockThreshold?: number;
};

export class ProductService {
  static async list(params: { page: number; pageSize: number; q?: string }) {
    const q = params.q?.trim();
    const where = q
      ? {
          OR: [
            { name: { contains: q } },
            { sku: { contains: q } }
          ]
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize
      }),
      prisma.product.count({ where })
    ]);

    return { items, total, page: params.page, pageSize: params.pageSize };
  }

  static async get(id: number) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        stockMovements: {
          orderBy: { createdAt: "desc" },
          take: 20
        }
      }
    });
    if (!product) throw new ResourceNotFoundError("Product not found");
    return product;
  }

  static async create(input: ProductInput) {
    const product = await prisma.product.create({
      data: {
        ...input,
        price: input.price.toFixed(2),
        description: input.description || null,
        stockQuantity: input.stockQuantity ?? 0,
        lowStockThreshold: input.lowStockThreshold ?? 5,
        stockMovements:
          (input.stockQuantity ?? 0) > 0
            ? {
                create: {
                  movementType: "STOCK_IN",
                  quantityDelta: input.stockQuantity ?? 0,
                  unitPrice: input.price.toFixed(2),
                  notes: "Initial stock"
                }
              }
            : undefined
      }
    });

    void AuditService.log("product", product.id, "PRODUCT_CREATED", product);
    return product;
  }

  static async update(id: number, input: Partial<ProductInput>) {
    await ProductService.ensureExists(id);
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...input,
        price: input.price === undefined ? undefined : input.price.toFixed(2),
        description: input.description === undefined ? undefined : input.description || null
      }
    });

    void AuditService.log("product", product.id, "PRODUCT_UPDATED", { ...input, name: product.name });
    return product;
  }

  static async delete(id: number) {
    const product = await ProductService.ensureExists(id);
    const saleCount = await prisma.sale.count({ where: { productId: id } });
    if (saleCount > 0) {
      throw new ConflictError("CANNOT_DELETE_PRODUCT", "This product has sales history and cannot be deleted.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.stockMovement.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
    });
    void AuditService.log("product", id, "PRODUCT_DELETED", { name: product.name, sku: product.sku });
    return { id };
  }

  static async adjust(id: number, delta: number, reason: string) {
    if (delta === 0) throw new ValidationError("Adjustment cannot be zero", { delta: "Adjustment cannot be zero" });

    const product = await prisma.$transaction(async (tx) => {
      const current = await tx.product.findUnique({ where: { id } });
      if (!current) throw new ResourceNotFoundError("Product not found");

      const nextStock = current.stockQuantity + delta;
      if (nextStock < 0) {
        throw new ConflictError("NEGATIVE_STOCK_RESULT", "Adjustment would result in negative stock.", {
          stockQuantity: current.stockQuantity,
          delta
        });
      }

      await tx.stockMovement.create({
        data: {
          productId: id,
          movementType: "ADJUSTMENT",
          quantityDelta: delta,
          unitPrice: current.price,
          notes: reason
        }
      });

      return tx.product.update({
        where: { id },
        data: { stockQuantity: nextStock }
      });
    });

    void AuditService.log("product", id, "STOCK_ADJUSTED", {
      productName: product.name,
      sku: product.sku,
      delta,
      reason,
      stockQuantity: product.stockQuantity
    });
    return product;
  }

  static async importRows(rows: ProductInput[]) {
    const results: { imported: Awaited<ReturnType<typeof ProductService.create>>[]; errors: Array<{ row: number; sku: string; reason: string }> } = {
      imported: [],
      errors: []
    };

    for (const [index, row] of rows.entries()) {
      try {
        const product = await ProductService.create(row);
        results.imported.push(product);
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Invalid row";
        results.errors.push({ row: index + 2, sku: row.sku, reason });
      }
    }

    void AuditService.log("product", 0, "CSV_IMPORT", {
      imported: results.imported.length,
      failed: results.errors.length
    });

    return {
      importedCount: results.imported.length,
      failedCount: results.errors.length,
      errors: results.errors
    };
  }

  private static async ensureExists(id: number) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ResourceNotFoundError("Product not found");
    return product;
  }
}
