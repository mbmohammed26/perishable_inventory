# FreshStock — Smart Perishable Inventory Engine

**Automated dynamic pricing, batch-level expiry tracking, and hard POS checkout locking for grocery retailers.**

FreshStock helps supermarkets and grocery stores reduce perishable food waste, automatically discount near-expiry stock before it spoils, and strictly block expired products from ever being sold at the register.

---

## Key Features

- **Lot & Batch-Level Expiry Tracking:** Every delivery is tracked by explicit lot number, sell-by date, initial quantity, and remaining shelf units.
- **Automated Dynamic Markdowns (Strategy Pattern):** Shelf prices automatically step down as sell-by dates approach (`4–7 days → 20% off`, `1–3 days → 50% off`, `Final day → 80% off`), while regulated departments (e.g., Infant Nutrition) remain strictly protected from discounting.
- **Hard POS Checkout Lock:** Scanning or attempting to purchase any expired lot triggers an immediate HTTP `422` block, an audio warning chime, a full-screen **STOP — EXPIRED ITEM** register alert, and an automatic compliance log entry.
- **Automatic FEFO Allocation:** Scanning a product barcode automatically selects the oldest *safe* (non-expired) lot first.
- **Concurrency-Safe Transactions:** Checkout uses PostgreSQL `Serializable` isolation with pessimistic row-level locking (`SELECT ... FOR UPDATE`) to prevent overselling under simultaneous register activity.
- **Preview Upcoming Days (Time-Travel Simulation):** Step the store calendar forward (`+1 Day`, `+3 Days`, `+7 Days`, or custom date) from the top bar to preview live price markdowns and expiry lockouts in seconds.
- **Grocery Store UI:** Clean 5-page interface designed for real store teams:
  - **Store Overview (`/`):** Executive KPIs with radial rings, Shelf Stock Overview chart, Shelf Health breakdown, and priority stock table.
  - **Checkout Register (`/pos`):** Fast barcode scanner, live Quick-Pick shelf, order summary, customer receipts, and expired-item lockout.
  - **Stock & Expiry (`/inventory`):** Full lot management, department/status filters, delivery intake modal, and write-off confirmation modal.
  - **Savings & Waste (`/analytics`):** Salvaged revenue vs. write-off loss, Automatic Markdown Schedule, and department value breakdown.
  - **Store Activity (`/audit`):** Filterable log of every blocked expired scan, automatic markdown, delivery, and write-off.

---

## Architecture & Tech Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Docker / Railway                             │
│                                                                      │
│   ┌───────────────────────┐   REST / JSON   ┌────────────────────┐   │
│   │   Next.js Frontend    │ ◄─────────────► │  Express + TS API  │   │
│   │   (apps/web :3000)    │                 │  (apps/api :4000)  │   │
│   └───────────────────────┘                 └─────────┬──────────┘   │
│                                                       │              │
│                                        ┌──────────────┴──────────┐   │
│                                        ▼                         ▼   │
│                               ┌─────────────────┐     ┌────────────┐ │
│                               │  PostgreSQL 16  │     │  Redis 7   │ │
│                               │  (Prisma ORM)   │     │  (BullMQ)  │ │
│                               └─────────────────┘     └────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Web Audio API |
| **Backend API** | Node.js 20, Express, TypeScript (OOP / Domain-Driven Design), Swagger UI (OpenAPI 3.0) |
| **Database & Queue** | PostgreSQL 16, Prisma ORM, Redis 7, BullMQ |
| **Testing & QA** | Vitest (unit, integration & concurrency stress tests), Playwright (E2E & API contract tests) |
| **Infrastructure** | Multi-stage Dockerfiles, Docker Compose, Railway-ready configuration |

---

## Repository Structure

```
.
├── apps/
│   ├── api/                 # Express + TypeScript backend, Prisma schema, OOP domain & services
│   │   ├── prisma/          # schema.prisma, migrations, seed.ts
│   │   ├── src/
│   │   │   ├── domain/      # Entities, exceptions, Strategy Pattern pricing strategies
│   │   │   ├── services/    # PricingEngine, Checkout, Inventory, SimulationClock, Scheduler
│   │   │   ├── controllers/ # REST route handlers
│   │   │   ├── routes/      # /api/pos, /api/inventory, /api/pricing, /api/simulation, /api/analytics
│   │   │   └── openapi.ts   # OpenAPI 3.0 specification (/api-docs)
│   │   └── Dockerfile
│   └── web/                 # Next.js App Router frontend
│       ├── src/
│       │   ├── app/         # Routes: /, /pos, /inventory, /analytics, /audit
│       │   ├── components/  # Sidebar, TopBar, KPI cards, charts, modals, BatchTable
│       │   ├── context/     # StoreContext (shared state & toasts)
│       │   └── lib/         # API client & Web Audio sound engine
│       ├── e2e/             # Playwright E2E & API contract specs
│       └── Dockerfile
├── docker-compose.yml       # PostgreSQL, Redis, API, and Web services
└── package.json             # Monorepo workspace scripts
```

---

## Quick Start

### Option A: Full Stack with Docker Compose (Recommended)

Requires Docker Engine 24+ and Docker Compose v2+.

```bash
# Build and start PostgreSQL, Redis, API, and Frontend
docker compose up --build -d

# Check container health
docker compose ps

# Stop all services
docker compose down
```

### Option B: Local Development (Node.js + Docker DBs)

Requires Node.js 20+ and npm 10+.

```bash
# 1. Install workspace dependencies
npm install

# 2. Start PostgreSQL and Redis containers
docker compose up -d postgres redis

# 3. Apply database migrations and seed demo grocery data
cd apps/api
npx prisma migrate deploy
npx ts-node-dev prisma/seed.ts
cd ../..

# 4. Run API and Frontend in separate terminals
npm run dev:api
npm run dev:web
```

### Local Service URLs

| Service | URL |
| :--- | :--- |
| **FreshStock Web App** | http://localhost:3000 |
| **API Health Check** | http://localhost:4000/health |
| **Interactive API Docs (Swagger UI)** | http://localhost:4000/api-docs |

---

## Running Tests

### Unit, Integration & Concurrency Tests (Vitest)
Covers domain entities, tiered/linear pricing strategies, virtual clock transitions, FEFO scanning, expired checkout lockouts, and concurrent race-condition guards (**25 tests**):

```bash
npm run test:unit
```

### End-to-End & API Contract Tests (Playwright)
Covers all 5 frontend pages, navigation, modals, POS scanning, and all 12 REST API endpoints (**29 tests**; requires PostgreSQL, Redis, and the API running):

```bash
npm run test:e2e
```

---

## API Reference

Interactive OpenAPI 3.0 documentation (Swagger UI) is served at `/api-docs` on the running API server (`http://localhost:4000/api-docs`), covering all Inventory, POS, Pricing, Simulation, and Analytics endpoints.

---

## Author & License

Built by **Mubarak Muhammad Yahaya**. Licensed under the **MIT License**.
