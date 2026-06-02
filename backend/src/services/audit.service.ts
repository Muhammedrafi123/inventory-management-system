import { prisma } from "../db.js";

type AuditMetadata = Array<{ label: string; value: string }>;

function parseDateFilter(value: string, endOfDay = false) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date(value);

  return new Date(
    year,
    month - 1,
    day,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0
  );
}

export class AuditService {
  static async log(entityType: string, entityId: number, action: string, changes: Record<string, unknown>) {
    try {
      await prisma.auditLog.create({
        data: {
          entityType,
          entityId,
          action,
          actor: "system",
          changes: JSON.stringify(changes)
        }
      });
    } catch (error) {
      console.error("Audit log failed", error);
    }
  }

  static describe(action: string, changes: Record<string, unknown>, entityLabel?: string) {
    const productName = String(changes.productName || changes.name || entityLabel || "product");
    const units = (value: unknown) => `${Math.abs(Number(value || 0))} ${Math.abs(Number(value || 0)) === 1 ? "unit" : "units"}`;
    switch (action) {
      case "PRODUCT_CREATED":
        return `Created product "${String(changes.name || entityLabel || "Unknown product")}"`;
      case "PRODUCT_UPDATED":
        return `Updated product "${String(changes.name || entityLabel || "Unknown product")}"`;
      case "PRODUCT_DELETED":
        return `Deleted product "${String(changes.name || entityLabel || "Unknown product")}"`;
      case "SALE_RECORDED":
        return `Sold ${units(changes.quantitySold)} of ${productName}`;
      case "STOCK_ADJUSTED": {
        const delta = Number(changes.delta || 0);
        const direction = delta >= 0 ? "Increased" : "Decreased";
        return `${direction} stock of ${productName} by ${units(delta)}`;
      }
      case "CSV_IMPORT":
        return `CSV import completed: ${changes.imported ?? 0} imported, ${changes.failed ?? 0} failed`;
      default:
        return action.replace(/_/g, " ").toLowerCase();
    }
  }

  static metadata(action: string, changes: Record<string, unknown>): AuditMetadata {
    switch (action) {
      case "PRODUCT_CREATED":
        return [
          ["SKU", changes.sku],
          ["Initial stock", changes.stockQuantity],
          ["Price", changes.price ? `$${Number(changes.price).toLocaleString()}` : undefined]
        ]
          .filter((item): item is [string, unknown] => item[1] !== undefined && item[1] !== null && item[1] !== "")
          .map(([label, value]) => ({ label, value: String(value) }));
      case "PRODUCT_UPDATED":
        return Object.entries(changes)
          .filter(([key]) => key !== "name")
          .slice(0, 4)
          .map(([key, value]) => ({ label: key.replace(/([A-Z])/g, " $1").trim(), value: String(value) }));
      case "PRODUCT_DELETED":
        return [
          ["SKU", changes.sku],
          ["Deleted record", "Product removed from catalog"]
        ]
          .filter((item): item is [string, unknown] => item[1] !== undefined && item[1] !== null && item[1] !== "")
          .map(([label, value]) => ({ label, value: String(value) }));
      case "SALE_RECORDED":
        return [
          ["Quantity", changes.quantitySold],
          ["Revenue", changes.totalAmount ? `$${Number(changes.totalAmount).toLocaleString()}` : undefined],
          ["Remaining stock", changes.remainingStock],
          ["Unit price", changes.unitPrice ? `$${Number(changes.unitPrice).toLocaleString()}` : undefined]
        ]
          .filter((item): item is [string, unknown] => item[1] !== undefined && item[1] !== null && item[1] !== "")
          .map(([label, value]) => ({ label, value: String(value) }));
      case "STOCK_ADJUSTED":
        return [
          ["Adjustment", `${Number(changes.delta || 0) > 0 ? "+" : ""}${changes.delta ?? 0}`],
          ["Reason", changes.reason],
          ["Current stock", changes.stockQuantity]
        ]
          .filter((item): item is [string, unknown] => item[1] !== undefined && item[1] !== null && item[1] !== "")
          .map(([label, value]) => ({ label, value: String(value) }));
      case "CSV_IMPORT":
        return [
          ["Imported", changes.imported],
          ["Failed", changes.failed]
        ]
          .filter((item): item is [string, unknown] => item[1] !== undefined && item[1] !== null && item[1] !== "")
          .map(([label, value]) => ({ label, value: String(value) }));
      default:
        return [];
    }
  }

  static async list(filters: {
    entityType?: string;
    action?: string;
    from?: string;
    to?: string;
    page: number;
    pageSize: number;
  }) {
    const where = {
      entityType: filters.entityType || undefined,
      action: filters.action || undefined,
      createdAt: {
        gte: filters.from ? parseDateFilter(filters.from) : undefined,
        lte: filters.to ? parseDateFilter(filters.to, true) : undefined
      }
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize
      }),
      prisma.auditLog.count({ where })
    ]);

    const productIds = items
      .filter((item) => item.entityType === "product")
      .map((item) => item.entityId);
    const saleIds = items
      .filter((item) => item.entityType === "sale")
      .map((item) => item.entityId);
    const [products, sales] = await Promise.all([
      productIds.length
        ? prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, sku: true } })
        : [],
      saleIds.length
        ? prisma.sale.findMany({
            where: { id: { in: saleIds } },
            include: { product: { select: { name: true, sku: true, stockQuantity: true } } }
          })
        : []
    ]);
    const productMap = new Map(products.map((product) => [product.id, product]));
    const saleMap = new Map(sales.map((sale) => [sale.id, sale]));

    return {
      items: items.map((item) => {
        const changes = JSON.parse(item.changes || "{}");
        const product = item.entityType === "product" ? productMap.get(item.entityId) : undefined;
        const sale = item.entityType === "sale" ? saleMap.get(item.entityId) : undefined;
        const entityLabel =
          product
            ? `${product.name} (${product.sku})`
            : sale
              ? `${sale.product.name} (${sale.product.sku})`
              : changes.sku
                ? `${changes.name || changes.productName || item.entityType} (${changes.sku})`
                : `${item.entityType} #${item.entityId}`;
        const enrichedChanges = {
          ...changes,
          productName: changes.productName || product?.name || sale?.product.name,
          sku: changes.sku || product?.sku || sale?.product.sku,
          remainingStock: changes.remainingStock ?? sale?.product.stockQuantity
        };
        return {
          ...item,
          changes: enrichedChanges,
          entityLabel,
          description: AuditService.describe(item.action, enrichedChanges, entityLabel),
          metadata: AuditService.metadata(item.action, enrichedChanges)
        };
      }),
      total,
      page: filters.page,
      pageSize: filters.pageSize
    };
  }
}
