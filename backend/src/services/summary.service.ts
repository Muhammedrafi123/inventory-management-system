import { prisma } from "../db.js";

export class SummaryService {
  static async get() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [products, recentSales, salesCount] = await Promise.all([
      prisma.product.findMany(),
      prisma.sale.findMany({
        include: { product: true },
        orderBy: { createdAt: "desc" },
        take: 10
      }),
      prisma.sale.count({ where: { createdAt: { gte: sevenDaysAgo } } })
    ]);

    const totalProducts = products.length;
    const totalStockUnits = products.reduce((sum, product) => sum + product.stockQuantity, 0);
    const totalInventoryValue = products.reduce(
      (sum, product) => sum + product.price.toNumber() * product.stockQuantity,
      0
    );
    const lowStockProducts = products
      .filter((product) => product.stockQuantity > 0 && product.stockQuantity <= product.lowStockThreshold)
      .sort((a, b) => a.stockQuantity - b.stockQuantity);
    const outOfStockProducts = products.filter((product) => product.stockQuantity === 0);

    return {
      metrics: {
        totalProducts,
        totalStockUnits,
        totalInventoryValue,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        recentSalesCount: salesCount
      },
      lowStockProducts,
      recentSales
    };
  }
}
