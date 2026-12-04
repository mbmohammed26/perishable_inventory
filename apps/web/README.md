# FreshStock Web Frontend (`apps/web`)

Next.js App Router frontend for **FreshStock — Smart Perishable Inventory Engine**.

## Pages & Routes

| Route | View | Description |
| :--- | :--- | :--- |
| `/` | **Store Overview** | Executive KPI cards with radial rings, Shelf Stock Overview chart, Shelf Health breakdown, and priority stock table. |
| `/pos` | **Checkout Register** | Cashier register with barcode scanner, live Quick-Pick catalog, order summary, receipts, and expired-item stop alert. |
| `/inventory` | **Stock & Expiry** | Full lot inventory table with department & status filters, stock depletion bars, delivery intake, and write-off modal. |
| `/analytics` | **Savings & Waste** | Financial recovery metrics, Automatic Markdown Schedule, and stock value by department. |
| `/audit` | **Store Activity** | Filterable log of blocked expired scans, automatic markdowns, deliveries, and write-offs. |

## Environment Variables

Create `apps/web/.env.local` for local development:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Scripts

Run from `apps/web` (or via root workspace scripts):

```bash
npm run dev          # Start Next.js dev server on http://localhost:3000
npm run build        # Production standalone build
npm run start        # Start production server
npm run lint         # Run ESLint
npm run test:e2e     # Run Playwright E2E & API contract test suite
```

For full setup and Docker Compose instructions, see the root [README.md](../../README.md).
