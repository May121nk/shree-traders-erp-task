# Shree Traders Mini ERP — Frontend

React 18 + Vite frontend for the Shree Traders Sales & Inventory Mini ERP. Styled with Tailwind CSS and designed for fast day-to-day billing workflows on laptop and desktop screens (with responsive navigation for smaller screens).

---

## Folder Structure

```text
frontend/
├── src/
│   ├── api/             # Axios instance (JWT + 401 interceptor) and endpoint helpers
│   ├── components/      # Layout, Sidebar, ProtectedRoute, Modal, ConfirmDialog, Pagination, Toast, States
│   ├── constants/       # Indian GST state codes, units, GST rates
│   ├── context/         # AuthContext (JWT session) and ToastContext (notifications)
│   ├── pages/           # All ERP screens (Dashboard, Customers, Products, Orders, Inventory, Invoices, Login)
│   ├── utils/           # INR currency/date formatters, live GST preview, form validators
│   ├── App.jsx          # Route definitions
│   ├── index.css        # Tailwind setup, reusable button/input styles, @media print invoice rules
│   └── main.jsx         # App root with BrowserRouter and providers
├── .env.example
├── Dockerfile
├── nginx.conf
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── package.json
```

---

## Getting Started

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

By default, Vite runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### Scripts
| Command | Description |
| :--- | :--- |
| `npm start` | Start Vite dev server with HMR and `/api` proxy |
| `npm run dev` | Alias for `npm start` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Pages & Routes

| Route | Page | Notes |
| :--- | :--- | :--- |
| `/login` | Login | Email/password login with quick-fill buttons for seeded Admin & Sales accounts |
| `/dashboard` | Dashboard | Monthly sales KPI, order status bars, top 5 products, low-stock table, recent orders |
| `/customers` | Customers | Search, state filter, server pagination, add/edit modal with GSTIN state-code validation, Admin delete |
| `/products` | Products | Search, GST rate & low-stock filters, read-only current stock badge, Admin CRUD, link to product ledger |
| `/orders` | Sales Orders | Search, status filter, server pagination, Excel export button |
| `/orders/new` | Create Order | Multi-item form, live CGST+SGST vs IGST indicator, available stock warnings, live total preview |
| `/orders/:id` | Order Detail | Confirm order (with SKU-level shortage table if blocked), cancel order, generate/view invoice, audit log |
| `/orders/:id/edit` | Edit Draft | Draft-only editor backed by server recalculation |
| `/inventory` | Inventory Ledger | Two tabs: per-product running balance ledger and paginated global movement log |
| `/invoices` | Invoices | Searchable invoice list with PDF download |
| `/invoices/:id` | Printable Invoice | A4 print-ready Tax Invoice with slab-wise tax summary, Indian currency words, Print and PDF buttons |

---

## State & Error Handling

- **AuthContext** verifies the saved JWT on load via `GET /api/auth/me` and exposes `user`, `isAdmin`, `isSales`, `login`, and `logout`.
- **Axios interceptor** attaches the Bearer token automatically and clears the session / redirects to `/login` on `401` responses.
- **Loading, empty, and error states** are handled on every list and detail screen.
- **Tamper-resistant printing:** Official **Print** buttons on Invoices, Sales Orders, and the Product Stock Ledger fetch fresh server-generated PDFs from MongoDB via a hidden iframe (`printPdfFromApi`), so DevTools DOM edits cannot alter printed documents. Fallback `@media print` CSS also hides browser URL headers/footers (`@page { margin: 0 }`) and forces clean light-paper output.
- **Dark / Light mode:** Managed by `ThemeContext` (`darkMode: 'class'`), persisted in `localStorage` (`shree_erp_theme`) with an inline pre-paint script in `index.html` to prevent theme flash on reload. The A4 invoice preview stays white-paper for realistic print preview.

---

## Environment Variables

See [`frontend/.env.example`](./.env.example):
- `VITE_API_BASE_URL` — Defaults to `/api`. Set to the full backend API URL (e.g. `https://api.example.com/api`) when hosting the frontend and backend on separate domains.
