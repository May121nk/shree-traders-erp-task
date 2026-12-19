# Shree Traders — Mini ERP (Sales & Inventory)

A MERN stack web app built for **Shree Traders**, a wholesale business in Madhya Pradesh, to replace manual Excel tracking for customers, products, GST sales orders, stock movements, and tax invoices.

The backend and frontend live in separate folders with their own READMEs:
- [`backend/README.md`](./backend/README.md) — API routes, architecture, stock concurrency, seed data, and tests.
- [`frontend/README.md`](./frontend/README.md) — Pages, routing, state management, and UI structure.

---

## Live Demo

- **Frontend (Vercel):** https://shree-traders-erp.vercel.app
- **Backend API Health (Render):** https://shree-traders-erp-api.onrender.com/api/health
- **Database:** MongoDB Atlas (Free M0)

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@shreetraders.in` | `Admin@123` |
| Sales User | `sales@shreetraders.in` | `Sales@123` |

> **Note:** The backend runs on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.

---

## Tech Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), Zod, JWT, bcryptjs, PDFKit, ExcelJS, Jest
- **Frontend:** React 18 (Vite), React Router v6, Context API, Axios, Tailwind CSS, Lucide Icons
- **Containerization:** Docker Compose (MongoDB + API + Nginx-served React build)

---

## Key Features

- **JWT Auth & Role-Based Access Control (Admin / Sales User)**
  - Unauthenticated requests return `401`; unauthorized role actions return `403` from the API (not just hidden UI buttons).
- **Customer Master**
  - Full CRUD with 15-character GSTIN format validation and state-code matching.
  - Server-side search (name, phone, GSTIN), state filter, and pagination.
- **Product Master**
  - Unique SKU, unit (`Pcs`, `Kg`, `Box`), selling price, GST rate (`0, 5, 12, 18, 28%`), opening stock, and reorder level.
  - Current stock is read-only and cannot be edited directly through the product form or API.
- **Sales Orders**
  - Multi-item orders with auto-generated sequential numbers (`SO-2026-0001`).
  - Server-side GST calculation: **CGST + SGST** for Madhya Pradesh buyers (state code `23`), **IGST** for buyers in other states.
  - Status flow: `Draft -> Confirmed -> Invoiced`, or `Cancelled`.
  - Confirming deducts stock atomically and blocks confirmation if any item is short (showing exact SKU, required, available, and shortfall).
  - Cancelling a confirmed order (Admin only) restores stock and writes reversal entries.
  - Invoiced orders cannot be edited or cancelled.
  - Includes an activity/audit log on every order and **Excel export (`.xlsx`)**.
- **Inventory Stock Ledger**
  - Every stock change (`opening`, `sale`, `reversal`) is logged with reference, user, and timestamp.
  - Per-product ledger view with a running balance column, plus a filterable global movement log.
- **Invoices**
  - Generated from confirmed orders with sequential numbers (`INV-2026-0001`).
  - Print-ready A4 Tax Invoice page with seller/buyer GST details, slab-wise tax breakup, and total in Indian Rupee words (Lakh/Crore system).
  - **PDF download** powered by PDFKit.
- **Dashboard**
  - Current month sales value, order counts by status, top 5 products by quantity sold, low-stock alerts, and recent orders.

---

## Bonus Tasks Completed (from Assignment Brief)

All **7 out of 7** optional bonus tasks are implemented:

| Bonus Task | Status | Implementation |
| :--- | :---: | :--- |
| Invoice PDF download | Done | Server-side A4 Tax Invoice PDF via `pdfkit` (`GET /api/invoices/:id/pdf`) |
| Export order list to Excel | Done | Filtered `.xlsx` export via `exceljs` (`GET /api/orders/export`) |
| Unit tests (tax & stock logic) | Done | 4 Jest suites covering tax splits, odd-paisa rounding, atomic stock deduction/rollback, Indian words & GSTIN validation |
| Docker Compose setup | Done | `docker-compose.yml` running MongoDB 7, Node API, and Nginx-served React app |
| API documentation | Done | Postman collection at `backend/docs/ShreeTraders-MiniERP.postman_collection.json` |
| Order audit log | Done | Tracks who created, updated, confirmed, invoiced, or cancelled each order with timestamp and role |
| Live deployment | Done | Frontend on Vercel, Backend on Render (Docker), Database on MongoDB Atlas |

---

## Additional Engineering Enhancements (Beyond the Brief)

Extra reliability, security, and usability improvements added beyond the core requirements:

- **Tamper-Resistant Server-Side Printing & SHA-256 Verification:** Clicking **Print** on Invoices, Sales Orders, or the Product Stock Ledger fetches a fresh backend-generated PDF directly from MongoDB (never the mutable browser DOM), so DevTools edits cannot affect printed output. Every generated PDF stamps a deterministic **16-character SHA-256 verification code** and `Page X of Y` footer.
- **Product Stock Ledger Exports:** Server-generated PDF print (`GET /api/inventory/products/:productId/ledger/pdf`) and `.xlsx` export (`GET /api/inventory/products/:productId/ledger/export`) for per-product movement audits.
- **Excel Formula Injection Protection:** Exported text cells starting with `=`, `+`, `-`, or `@` are safely escaped before writing `.xlsx` files.
- **Dark / Light Mode:** Class-based theme toggle (`ThemeContext` + `localStorage`) with a pre-paint script to avoid theme flash on reload. The A4 invoice preview stays white-paper for accurate print preview, and print output always forces clean light-paper colors.
- **Order Lifecycle Stepper & Serial Numbers:** Visual `Draft → Confirmed → Invoiced` progress bar on order detail pages, continuous `S.No.` numbering across paginated tables/exports, and duplicate-product combined-quantity warnings in the order form.
- **Production Hardening:** Global API & login rate limiting, Helmet headers, strict `403` CORS errors, DB-aware `/api/health` readiness check (`503` when DB is disconnected), and a React `ErrorBoundary`.
- **Clean-Sheet Print Styles:** `@page { size: A4; margin: 0 }` styles remove browser URL / date / page-counter headers when printing summary views directly.

---

## Role Permissions

| Action | Admin | Sales User |
| :--- | :---: | :---: |
| Login / View Dashboard | Yes | Yes |
| View / Create / Edit Customers | Yes | Yes |
| Delete Customers | Yes | No (`403`) |
| View Products & Stock Ledger | Yes | Yes |
| Create / Edit / Delete Products | Yes | No (`403`) |
| Create / Edit Draft Orders | Yes | Yes |
| Confirm Draft Orders | Yes | Yes |
| Cancel Draft Orders | Yes | Yes |
| Cancel Confirmed Orders (restores stock) | Yes | No (`403`) |
| Generate / View / Print / Download Invoices | Yes | Yes |

---

## Local Setup

### Prerequisites
- Node.js `>= 18`
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm start
```
The API will run at `http://localhost:5000`.

### 2. Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm start
```
Open `http://localhost:5173` in your browser.

### 3. Run Unit Tests
```bash
cd backend
npm test
```

### Alternative: Run with Docker Compose
From the repository root:
```bash
docker compose up --build
```
Then seed the database once in another terminal:
```bash
docker compose exec backend npm run seed
```
Access the app at `http://localhost:5173` and the API at `http://localhost:5000/api/health`.

---

## Seed Login Credentials

Running `npm run seed` inside `backend/` creates 1 Admin, 1 Sales User, 5 customers (across MP, Maharashtra, Gujarat, and Rajasthan), 10 products (covering all GST slabs 0–28% with low-stock examples), opening stock ledger entries, and 3 sample orders (1 invoiced, 1 confirmed, 1 draft).

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Admin | Rajesh Sharma | `admin@shreetraders.in` | `Admin@123` |
| Sales User | Priya Verma | `sales@shreetraders.in` | `Sales@123` |

*(You can override these in `backend/.env` using `SEED_ADMIN_*` and `SEED_SALES_*`.)*

---

## Environment Variables Explained

### Backend (`backend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `NODE_ENV` | Runtime mode (`development`, `test`, or `production`). |
| `PORT` | Port the Express server listens on (default `5000`). |
| `MONGO_URI` | MongoDB connection string (local instance or Atlas URI). |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens. Use a strong random string in production. |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `1d`, `12h`). |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated (e.g. `http://localhost:5173`). |
| `SELLER_NAME` | Company name printed on invoices. |
| `SELLER_ADDRESS` | Seller billing address shown on invoices. |
| `SELLER_STATE` | Seller state name (`Madhya Pradesh`). |
| `SELLER_STATE_CODE` | 2-digit GST state code (`23`). Used to decide CGST+SGST vs IGST. |
| `SELLER_GSTIN` | Seller's 15-character GSTIN printed on invoices. |
| `SELLER_PHONE` / `SELLER_EMAIL` | Optional seller contact details on invoices. |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Optional override for seeded Admin login. |
| `SEED_SALES_EMAIL` / `SEED_SALES_PASSWORD` | Optional override for seeded Sales User login. |

### Frontend (`frontend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for backend API calls. Defaults to `/api`, which Vite proxies to `http://localhost:5000` in development and Nginx proxies to the backend container in Docker. Set the full URL (e.g. `https://your-api.onrender.com/api`) when deploying frontend and backend separately. |

---

## Assumptions Made

1. **Product master permissions:** Admin can create, edit, and delete products. Sales Users have read-only access to the product master and stock ledger, and cannot delete customers or cancel confirmed orders. Sales Users can create/edit customers and handle draft/confirm/invoice order flows.
2. **Stock concurrency without requiring a MongoDB replica set:** Local MongoDB installations run as standalone servers by default, where multi-document transactions throw an error. To keep the app safe against negative stock *everywhere* (standalone or Atlas), stock deduction uses atomic conditional updates (`findOneAndUpdate({ _id, currentStock: { $gte: qty } }, { $inc: { currentStock: -qty } })`) with automatic compensating rollback if any line item fails. Order state transitions (`draft -> confirmed`, `confirmed -> cancelled`, `confirmed -> invoiced`) also use atomic status guards so double-clicks cannot double-deduct or double-restore stock.
3. **Historical accuracy via snapshots:** Customer details, seller details, product names, SKUs, units, and GST rates are snapshotted onto orders and invoices when saved/issued so later master edits never alter past invoices.
4. **Dashboard sales value:** Counts `confirmed` and `invoiced` orders for the current calendar month (excludes `draft` and `cancelled`).
5. **GST rounding:** Line taxes round to 2 decimal places (`round2`). For intra-state splits, `SGST = taxAmount - CGST` so the two halves always sum back to the exact line tax with zero 1-paisa drift.
6. **Deletion guards:** Customers with existing orders and products referenced in orders return `409 Conflict` on delete to preserve ledger and invoice integrity.

---

## What I Would Improve With More Time

- **True MongoDB transactions (replica set mode):** Enable multi-document sessions automatically when connected to a replica set/Atlas while keeping the atomic conditional update path as a safeguard.
- **Purchase orders & stock-in adjustments:** Add supplier management, Goods Receipt Notes (GRN), and Admin-approved stock adjustments with reason codes.
- **Payment tracking:** Track partial/full payments against invoices (UPI, NEFT, Cash, Cheque) with overdue aging reports.
- **HSN/SAC codes & GST checksum:** Store HSN codes on products and validate the 15th GSTIN checksum digit algorithmically.
- **Refresh tokens & password management:** Add refresh token rotation, forgot/reset password flow, and a user management screen for Admin.
- **Integration tests & CI:** Add Supertest API integration tests using `mongodb-memory-server` and a GitHub Actions workflow for lint/test/build checks.
- **Credit notes:** Support returns/credit notes instead of only full order cancellations.

---

## API Documentation

A ready-to-import Postman collection is included at:
`backend/docs/ShreeTraders-MiniERP.postman_collection.json`

---

## Suggested Screen Recording Flow (3–5 minutes)

1. Log in as Sales User, show dashboard and role restrictions.
2. Create a customer (show GSTIN state-code validation) and log in as Admin to create a product with opening stock.
3. Create a draft sales order (show intra-state CGST+SGST vs inter-state IGST calculation).
4. Confirm the order and verify stock decreases in both the Products list and Inventory Ledger.
5. Create another draft order with quantity above available stock and attempt confirmation to show the blocking error with SKU breakdown.
6. Cancel the confirmed order as Admin and verify stock restores with a `reversal` ledger entry.
7. Open/generate an invoice, show tax breakup + amount in words + PDF download / print view.
8. Return to the Dashboard to show updated monthly sales, status counts, top 5 products, and low-stock list.
