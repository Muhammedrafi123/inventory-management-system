import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function execute(sql: string) {
  await prisma.$executeRawUnsafe(sql);
}

async function main() {
  await execute(`
    CREATE TABLE IF NOT EXISTS "products" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "name" TEXT NOT NULL,
      "sku" TEXT NOT NULL,
      "description" TEXT,
      "price" DECIMAL NOT NULL,
      "stock_quantity" INTEGER NOT NULL DEFAULT 0,
      "low_stock_threshold" INTEGER NOT NULL DEFAULT 5,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await execute(`CREATE UNIQUE INDEX IF NOT EXISTS "products_sku_key" ON "products"("sku")`);
  await execute(`
    CREATE TABLE IF NOT EXISTS "sales" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "product_id" INTEGER NOT NULL,
      "quantity_sold" INTEGER NOT NULL,
      "unit_price" DECIMAL NOT NULL,
      "total_amount" DECIMAL NOT NULL,
      "notes" TEXT,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "sales_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
    )
  `);
  await execute(`
    CREATE TABLE IF NOT EXISTS "stock_movements" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "product_id" INTEGER NOT NULL,
      "movement_type" TEXT NOT NULL,
      "quantity_delta" INTEGER NOT NULL,
      "reference_id" INTEGER,
      "unit_price" DECIMAL,
      "notes" TEXT,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "stock_movements_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
    )
  `);
  await execute(`
    CREATE TABLE IF NOT EXISTS "audit_logs" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "entity_type" TEXT NOT NULL,
      "entity_id" INTEGER NOT NULL,
      "action" TEXT NOT NULL,
      "actor" TEXT DEFAULT 'system',
      "changes" TEXT NOT NULL,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
