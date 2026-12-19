# Shree Traders Mini ERP — Backend API

Node.js + Express + MongoDB REST API following a layered structure (`routes -> controllers -> services -> models`). Business logic such as GST tax calculation, stock concurrency, sequential numbering, and invoice generation lives inside `src/services/`.

---

## Folder Structure

```text
backend/
├── docs/
│   └── ShreeTraders-MiniERP.postman_collection.json
├── src/
│   ├── config/          # Env loader and MongoDB connection
│   ├── constants/       # Roles, GST slabs, units, Indian state codes
│   ├── controllers/     # Thin HTTP handlers using asyncHandler + sendSuccess
│   ├── middlewares/     # JWT auth, RBAC authorize, Zod validate, central error handler
│   ├── models/          # Mongoose schemas with validation and indexes
│   ├── routes/          # Express route definitions
│   ├── seed/            # Database seed script (users, customers, products, sample orders)
│   ├── services/        # Business logic (tax, atomic stock, orders, invoices, PDF, Excel)
│   ├── tests/           # Jest unit tests
│   ├── utils/           # AppError, API response helper, pagination, Indian number-to-words
│   ├── validators/      # Zod request schemas
│   ├── app.js           # Express app setup (Helmet, CORS, Morgan, routes, error handler)
│   └── server.js        # Entry point with graceful shutdown & unhandled rejection handling
├── .env.example
├── Dockerfile
├── jest.config.js
└── package.json
```

---

## Getting Started

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm start
```

### Scripts
| Command | Description |
| :--- | :--- |
| `npm start` | Start the API server (`node src/server.js`) |
| `npm run dev` | Start with Nodemon auto-reload for development |
| `npm run seed` | Reset collections and seed Admin, Sales User, 5 customers, 10 products, and 3 sample orders |
| `npm test` | Run Jest unit tests |

---

## API Endpoints

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

### Health & Config
- `GET /api/health` — Service health check
- `GET /api/meta/config` — Public seller profile summary & Indian GST state list

### Auth
- `POST /api/auth/login` — Email/password login (rate-limited, returns JWT + user)
- `GET /api/auth/me` — Fetch logged-in user profile

### Customers
- `GET /api/customers?page=1&limit=10&search=&state=` — Search & paginate customers
- `GET /api/customers/:id` — Get single customer
- `POST /api/customers` — Create customer (validates 15-char GSTIN & matching state code)
- `PUT /api/customers/:id` — Update customer
- `DELETE /api/customers/:id` — Delete customer (**Admin only**; blocked with `409` if linked to orders)

### Products
- `GET /api/products?page=1&limit=10&search=&gstRate=&lowStock=` — List & filter products
- `GET /api/products/:id` — Get single product
- `POST /api/products` — Create product (**Admin only**; logs opening stock movement)
- `PUT /api/products/:id` — Update product (**Admin only**; rejects direct `currentStock` / `openingStock` edits)
- `DELETE /api/products/:id` — Delete product (**Admin only**; blocked with `409` if used in orders)

### Sales Orders
- `GET /api/orders?page=1&limit=10&search=&status=&fromDate=&toDate=` — List & filter orders
- `GET /api/orders/export?search=&status=` — Download filtered orders as `.xlsx`
- `GET /api/orders/:id/pdf` — Download/print A4 Sales Order PDF (server-generated with SHA-256 verification code)
- `GET /api/orders/:id` — Order detail including items, tax breakup, and `auditLog`
- `POST /api/orders` — Create draft order (`SO-YYYY-XXXX` generated atomically; totals computed on server)
- `PUT /api/orders/:id` — Edit draft order (`409` if not draft)
- `POST /api/orders/:id/confirm` — Confirm draft order and atomically deduct stock (`409` with `insufficientItems` if short)
- `POST /api/orders/:id/cancel` — Cancel draft (both roles) or confirmed order (**Admin only**; restores stock). Blocked for invoiced orders (`409`).

### Inventory
- `GET /api/inventory/movements?page=1&limit=20&type=&search=&product=` — Paginated movement feed
- `GET /api/inventory/products/:productId/ledger/pdf` — Download/print A4 Product Stock Ledger PDF (server-generated with SHA-256 verification code)
- `GET /api/inventory/products/:productId/ledger/export` — Download Product Stock Ledger as `.xlsx`
- `GET /api/inventory/products/:productId/ledger` — Full chronological ledger with running balance for a product

### Invoices
- `GET /api/invoices?page=1&limit=10&search=` — List invoices
- `GET /api/invoices/:id` — Invoice detail
- `POST /api/invoices/from-order/:orderId` — Generate `INV-YYYY-XXXX` from a confirmed order
- `GET /api/invoices/:id/pdf` — Download A4 Tax Invoice PDF

### Dashboard
- `GET /api/dashboard/summary` — Monthly sales total, status counts, top 5 products, low-stock list, recent orders

---

## Response Format

All JSON responses follow a consistent envelope:

```json
{
  "success": true,
  "message": "Customers fetched",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

Errors return `success: false`, a readable `message`, proper HTTP status code (`400`, `401`, `403`, `404`, `409`, `500`), and optional `details`.

---

## How Stock Safety Works

1. Duplicate product lines in the same order are aggregated before deduction so the combined quantity is checked.
2. Confirming an order first atomically claims the `draft -> confirmed` transition (`findOneAndUpdate({ _id, status: 'draft' }, ...)`). A second concurrent confirm receives `409` instead of double-deducting.
3. Each product is deducted via `findOneAndUpdate({ _id, currentStock: { $gte: qty } }, { $inc: { currentStock: -qty } })`. Stock cannot go negative even under parallel confirmations.
4. If any line fails the stock check, all deductions applied earlier in the same call are rolled back, the order status reverts to `draft`, and a `409` response lists each short item (`sku`, `required`, `available`, `shortfall`).
5. Cancelling a confirmed order uses the same atomic status guard (`confirmed -> cancelled`) before restoring stock, preventing duplicate reversals on double-click.

---

## Unit Tests

Run `npm test` in `backend/` to execute Jest tests covering:
- `tax.service.test.js` — Intra-state CGST/SGST split, odd-paisa balance, inter-state IGST, 0% GST, tax slab summary
- `stock.service.test.js` — Duplicate line aggregation, atomic deduction, compensating rollback on shortage, cancellation reversal
- `numberToWords.test.js` — Indian Rupee Lakh/Crore conversion including paise
- `gstin.validator.test.js` — GSTIN format and state-code consistency checks

---

## Seeded Environment Notes

Refer to [`backend/.env.example`](./.env.example) for all configuration keys. Never commit your real `.env` file.
