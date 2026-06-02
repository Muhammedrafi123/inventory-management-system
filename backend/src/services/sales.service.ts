import { prisma } from "../db.js";
import { InsufficientStockError, ResourceNotFoundError } from "../errors/AppError.js";
import { AuditService } from "./audit.service.js";

export class SalesService {
  static async record(input: { productId: number; quantitySold: number; notes?: string | null }) {
    const sale = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: input.productId } });
      if (!product) throw new ResourceNotFoundError("Product not found");
      if (product.stockQuantity < input.quantitySold) throw new InsufficientStockError(product.stockQuantity);

      const totalAmount = product.price.mul(input.quantitySold);
      const createdSale = await tx.sale.create({
        data: {
          productId: input.productId,
          quantitySold: input.quantitySold,
          unitPrice: product.price,
          totalAmount,
          notes: input.notes || null
        },
        include: { product: true }
      });

      await tx.stockMovement.create({
        data: {
          productId: input.productId,
          movementType: "SALE",
          quantityDelta: -input.quantitySold,
          referenceId: createdSale.id,
          unitPrice: product.price,
          notes: input.notes || null
        }
      });

      await tx.product.update({
        where: { id: input.productId },
        data: { stockQuantity: product.stockQuantity - input.quantitySold }
      });

      return createdSale;
    });

    void AuditService.log("sale", sale.id, "SALE_RECORDED", {
      productId: sale.productId,
      productName: sale.product.name,
      sku: sale.product.sku,
      quantitySold: sale.quantitySold,
      unitPrice: sale.unitPrice.toString(),
      totalAmount: sale.totalAmount.toString(),
      remainingStock: sale.product.stockQuantity - sale.quantitySold
    });
    return sale;
  }

  static async list(params: { page: number; pageSize: number }) {
    const [items, total] = await Promise.all([
      prisma.sale.findMany({
        include: { product: true },
        orderBy: { createdAt: "desc" },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize
      }),
      prisma.sale.count()
    ]);

    return { items, total, page: params.page, pageSize: params.pageSize };
  }
}
