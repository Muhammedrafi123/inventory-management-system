import request from "supertest";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";
import type { Express } from "express";

process.env.DATABASE_URL = "file:test?mode=memory&cache=shared";

let app: Express;
let prisma: PrismaClient;

async function resetDb() {
  await prisma.auditLog.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.product.deleteMany();
}

async function ensureDb() {
  await prisma.$executeRawUnsafe(`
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
  await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "products_sku_key" ON "products"("sku")`);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "sales" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "product_id" INTEGER NOT NULL,
      "quantity_sold" INTEGER NOT NULL,
      "unit_price" DECIMAL NOT NULL,
      "total_amount" DECIMAL NOT NULL,
      "notes" TEXT,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "stock_movements" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "product_id" INTEGER NOT NULL,
      "movement_type" TEXT NOT NULL,
      "quantity_delta" INTEGER NOT NULL,
      "reference_id" INTEGER,
      "unit_price" DECIMAL,
      "notes" TEXT,
      "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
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

async function run() {
  ({ app } = await import("./app.js"));
  ({ prisma } = await import("./db.js"));

  await ensureDb();

  await resetDb();
  {
    const response = await request(app).post("/api/products").send({
      name: "Bad Product",
      sku: "BAD-1",
      price: -1,
      stockQuantity: -2
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, "VALIDATION_ERROR");
  }

  await resetDb();
  {
    const product = { name: "Keyboard", sku: "KEY-1", price: 1200, stockQuantity: 5 };
    await request(app).post("/api/products").send(product);
    const response = await request(app).post("/api/products").send(product);

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, "SKU_ALREADY_EXISTS");
  }

  await resetDb();
  {
    const created = await request(app).post("/api/products").send({
      name: "Monitor",
      sku: "MON-1",
      price: 9999,
      stockQuantity: 6
    });

    const sale = await request(app).post("/api/sales").send({ productId: created.body.data.id, quantitySold: 2 });
    const product = await request(app).get(`/api/products/${created.body.data.id}`);

    assert.equal(sale.status, 201);
    assert.equal(product.body.data.stockQuantity, 4);
  }

  await resetDb();
  {
    const created = await request(app).post("/api/products").send({
      name: "Cable",
      sku: "CAB-1",
      price: 199,
      stockQuantity: 1
    });

    const response = await request(app).post("/api/sales").send({ productId: created.body.data.id, quantitySold: 2 });

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, "INSUFFICIENT_STOCK");
  }

  await resetDb();
  {
    const created = await request(app).post("/api/products").send({
      name: "Adapter",
      sku: "ADA-1",
      price: 499,
      stockQuantity: 3
    });
    await request(app).post("/api/sales").send({ productId: created.body.data.id, quantitySold: 1 });

    const response = await request(app).delete(`/api/products/${created.body.data.id}`);

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, "CANNOT_DELETE_PRODUCT");
  }

  await resetDb();
  await prisma.$disconnect();
  console.log("Backend tests passed");
}

run().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
