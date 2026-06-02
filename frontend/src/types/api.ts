export type Product = {
  id: number;
  name: string;
  sku: string;
  description?: string | null;
  price: string;
  stockQuantity: number;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
  stockMovements?: StockMovement[];
};

export type Sale = {
  id: number;
  productId: number;
  quantitySold: number;
  unitPrice: string;
  totalAmount: string;
  notes?: string | null;
  createdAt: string;
  product: Product;
};

export type StockMovement = {
  id: number;
  productId: number;
  movementType: "SALE" | "STOCK_IN" | "ADJUSTMENT";
  quantityDelta: number;
  referenceId?: number | null;
  notes?: string | null;
  createdAt: string;
};

export type AuditLog = {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  actor?: string | null;
  changes: Record<string, unknown>;
  description: string;
  entityLabel?: string;
  metadata?: Array<{ label: string; value: string }>;
  createdAt: string;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type Summary = {
  metrics: {
    totalProducts: number;
    totalStockUnits: number;
    totalInventoryValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    recentSalesCount: number;
  };
  lowStockProducts: Product[];
  recentSales: Sale[];
};
