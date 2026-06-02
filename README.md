# Inventory Management System

Full-stack assessment project for an ERP-style Inventory Management System.

## Stack

- Frontend: React, TypeScript, Vite, TailwindCSS, TanStack Query
- Backend: Node.js, Express, TypeScript
- Database: Prisma, SQLite

## Setup

```bash
npm install
copy .env.example .env
npm run db:setup
npm run prisma:seed
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:4000/api`

`npm run dev` runs `db:setup` first, then starts both API and frontend.

## Scripts

```bash
npm run dev
npm run build
npm run test
npm run db:setup
npm run prisma:seed
```

## Architecture

The app is split into `backend`, `frontend`, and `prisma`.

The backend uses a controller/service structure:

- Controllers parse HTTP input and return API responses.
- Services enforce business rules and own database transactions.
- Prisma Client is the only database access layer.
- `AuditService.log()` is called after primary operations and never blocks the main transaction.

The frontend uses:

- Local React state for modals, forms, filters, and drawer state.
- TanStack Query for server state, caching, and mutation invalidation.
- A single typed API client in `frontend/src/lib/api.ts`.

## Database Design

Tables:

- `products`: product catalog and authoritative current stock.
- `sales`: immutable sale records with unit price snapshot.
- `stock_movements`: append-only ledger of stock changes.
- `audit_logs`: immutable state-changing operation history.

Stock quantity is stored on `products.stock_quantity` as the current source of truth. `stock_movements` is used for traceability and movement history, not for recomputing current stock.

SQLite is used because the assessment allows any database and the project needs a simple local setup. Monetary values use Prisma `Decimal`.

## Business Rules

- SKU is unique at database level.
- Price cannot be negative.
- Stock cannot be negative.
- Sales cannot exceed available stock.
- Sale records are immutable.
- Audit logs are immutable.
- Products with sales history cannot be deleted.
- Stock adjustments cannot result in negative stock.

## API

All endpoints are prefixed with `/api`.

### Health

```bash
curl http://localhost:4000/api/health
```

### Products

```bash
curl "http://localhost:4000/api/products?page=1&pageSize=10"
curl "http://localhost:4000/api/products?q=mouse"
curl http://localhost:4000/api/products/1
```

```bash
curl -X POST http://localhost:4000/api/products ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Laptop Stand\",\"sku\":\"STAND-001\",\"price\":1499,\"stockQuantity\":12,\"lowStockThreshold\":3}"
```

```bash
curl -X PATCH http://localhost:4000/api/products/1 ^
  -H "Content-Type: application/json" ^
  -d "{\"price\":1299,\"description\":\"Updated product\"}"
```

```bash
curl -X DELETE http://localhost:4000/api/products/1
```

### Stock Adjustment

```bash
curl -X POST http://localhost:4000/api/products/1/adjust ^
  -H "Content-Type: application/json" ^
  -d "{\"delta\":5,\"reason\":\"Cycle count correction\"}"
```

### Sales

```bash
curl -X POST http://localhost:4000/api/sales ^
  -H "Content-Type: application/json" ^
  -d "{\"productId\":1,\"quantitySold\":2,\"notes\":\"Counter sale\"}"
```

```bash
curl "http://localhost:4000/api/sales?page=1&pageSize=10"
```

### Summary

```bash
curl http://localhost:4000/api/summary
```

### Audit Logs

```bash
curl "http://localhost:4000/api/audit-logs?page=1&pageSize=10"
curl "http://localhost:4000/api/audit-logs?entityType=product&action=STOCK_ADJUSTED"
```

### CSV Import

```bash
curl -X POST http://localhost:4000/api/products/import ^
  -F "file=@products.csv"
```

Expected columns:

```csv
name,sku,price,stock_quantity,description
Example Product,EX-001,99.99,10,Example description
```

## Error Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {
      "field": "error"
    }
  }
}
```

## Trade-offs

- SQLite does not support row-level `SELECT ... FOR UPDATE`. The sale flow is still wrapped in a Prisma transaction and updates stock atomically for this local assessment scope.
- Prisma migration engine failed locally on this Windows workspace, so `prisma/migrations/20260602000000_init/migration.sql` is included and `npm run db:setup` creates the same schema through Prisma Client. The application still uses Prisma + SQLite as required.
- Authentication, warehouses, purchase orders, returns, exports, and notifications are intentionally not implemented because they are out of scope in the PRD.

## Testing

```bash
npm run test
```

The test command performs TypeScript/build verification for both workspaces. A backend integration test file is included at `backend/src/app.test.ts`, but SQLite file locking on Windows can conflict with a running dev server, so run integration tests only after stopping the API process.

## Video Walkthrough Checklist

- Show Dashboard metrics, low-stock list, and recent sales.
- Show Products page search, add product, edit product, record sale, adjust stock, delete confirmation, detail drawer.
- Show CSV import result states.
- Show Audit Log filters and descriptions.
- Explain Prisma schema and the sale transaction service.
- Explain TanStack Query invalidation after mutations.

## AI Usage Disclosure

AI assistance was used to help plan, scaffold, and implement the project. All code should be reviewed and understood before submission. The architecture follows the provided PRD and assessment requirements.
