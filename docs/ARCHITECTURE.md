# 3DMS System Architecture

3DMS is structured as a decoupled monorepo with strict domain boundaries, shared deterministic pricing contracts, and zero-trust binary asset handling.

## Monorepo Layout

```text
3DMS/
├── apps/
│   ├── client/                   # Next.js 16 App Router + Three.js WebGL Storefront
│   │   ├── app/
│   │   │   ├── page.tsx          # Storefront & Hero 3D Stage
│   │   │   ├── models/[slug]/    # 3D Model Inspector & Print/License Configurator
│   │   │   ├── quote/            # Drag-and-Drop STL/GLB Mesh Inspector & Quoter
│   │   │   ├── portal/           # Customer Portal, Print Funnel & Signed Vault
│   │   │   └── admin/            # Admin Operations Center (KPIs, Orders, CRUD, Spools)
│   │   ├── components/
│   │   │   ├── viewer/           # Dynamic SSR-disabled Three.js WebGL Viewport
│   │   │   ├── CartDrawer.tsx    # Production Cart & Checkout Drawer
│   │   │   ├── Navbar.tsx        # Glassmorphism Global Navigation
│   │   │   ├── ModelCard.tsx     # Telemetry-rich 3D Catalog Card
│   │   │   ├── OrderFunnel.tsx   # 6-Stage Production Lifecycle Bar
│   │   │   └── StatusBadge.tsx   # Order & Quote Pill Indicators
│   │   ├── lib/                  # Typed API client, Zod schemas, STL/GLB parser, tests
│   │   └── store/                # Zustand Cart & Auth Stores
│   ├── packages/
│   │   └── shared/               # @3dms/shared domain TypeScript contracts & pricing math
│   └── server/                   # Laravel 13 Modular Monolith REST API
│       ├── app/
│       │   ├── Enums/            # UserRole, OrderStatus, QuoteStatus, AssetFormat, ApiErrorCode
│       │   ├── Exceptions/       # DomainException with structured ApiErrorCode
│       │   ├── Modules/
│       │   │   ├── Auth/         # Hashed SHA-256 Bearer tokens & RBAC middleware
│       │   │   ├── Catalog/      # 3D Models CRUD & verified asset attachment
│       │   │   ├── Filaments/    # Spool inventory, stock adjustments, low-stock flags
│       │   │   ├── Files/        # AssetSecurityService (Magic Bytes) & SignedDownloadController
│       │   │   ├── Health/       # /api/v1/health DB + storage probes
│       │   │   ├── Orders/       # Atomic transactions, snapshots, status machine, KPIs
│       │   │   └── Quotes/       # PricingCalculatorService & custom print quote workflow
│       │   └── Support/          # Unified ApiResponse JSON envelope
│       ├── database/             # Migrations (with down()), Factories, DatabaseSeeder
│       └── tests/Feature/        # End-to-end PHPUnit feature & security test suite
├── docker/                       # Nginx 1.27 + PHP 8.4 + Node 24 + MySQL 8 + Redis 7
└── docs/                         # 5 canonical UPPERCASE docs + Matte Carbon SVG diagrams
```

## Unified API Response Contract

Every `/api/v1/*` endpoint and exception renderer returns a deterministic envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Resource loaded.",
  "meta": {}
}
```

Errors populate `success: false`, `data: null`, and `meta.code` using the `ApiErrorCode` enum (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `INSUFFICIENT_STOCK`, `INVALID_STATUS_TRANSITION`, `INVALID_ASSET_SIGNATURE`, `RATE_LIMITED`).

## Database Schema & Relational Integrity

| Table | Key Columns & Indexes | Purpose |
| --- | --- | --- |
| `users` | `email` (unique), `role` (indexed) | RBAC principals (`customer`, `staff`, `admin`) |
| `api_tokens` | `user_id` (FK cascade), `token_hash` (SHA-256 unique), `expires_at` | Stateless Bearer token sessions with instant revocation |
| `filaments` | `material` (indexed), `stock_grams`, `low_stock_threshold_grams`, `is_active` | Physical spool catalog & real-time gram inventory |
| `models_3d` | `slug` (unique), `category`, `asset_format`, `asset_path` (private), `asset_sha256` | Printable & licensable 3D models metadata |
| `orders` | `order_number` (unique), `user_id`, `status`, `status_history` (JSON) | Production lifecycle records & audit log |
| `order_items` | `order_id`, `model_3d_id`, `filament_id`, `model_snapshot` (JSON), `filament_snapshot` (JSON) | Immutable historical line items insulated from future catalog edits |
| `quotes` | `quote_number` (unique), `filament_id`, `volume_cm3`, `estimated_price_cents`, `status` | Custom uploaded 3D print quote requests |

## Critical End-to-End Flows

### 1. Atomic Print Order & Immutable Snapshot Flow

1. Client submits cart lines (`model_3d_id`, `filament_id`, `quantity`, `scale_percent`, `infill_percent`, `layer_height_mm`) to `POST /api/v1/orders`.
2. `OrderService::placeOrder()` opens `DB::transaction()` and locks involved filament rows (`lockForUpdate()`).
3. Authoritative pricing is calculated server-side via `PricingCalculatorService` — client totals are never trusted.
4. Required grams are validated against `stock_grams`; shortfalls abort cleanly with `422 INSUFFICIENT_STOCK`.
5. Each `OrderItem` freezes `model_snapshot` and `filament_snapshot` JSON so future price/title changes never alter historical orders.
6. Cancelling an order before `printing` begins automatically restores reserved filament grams.

### 2. Order Production State Machine

```text
pending ──▶ slicing ──▶ printing ──▶ post_processing ──▶ shipped ──▶ delivered
   │           │           │                │
   └───────────┴───────────┴────────────────┴──▶ cancelled
```

Illegal transitions (e.g., jumping directly from `pending` to `shipped`) are rejected with `422 INVALID_STATUS_TRANSITION`.

### 3. Zero-Trust 3D Upload & Signed Download Vault

1. Admin uploads `.stl`, `.glb`, or `.3mf` via `POST /api/v1/models/{id}/asset` (or customer attaches a mesh to `POST /api/v1/quotes`).
2. `AssetSecurityService` checks file size, extension allowlist, executable signatures (`<?php`, `MZ`, `\x7FELF`, `<script`), and format-specific binary invariants, then writes the payload to `storage/app/private/{dir}/{uuid}.{ext}`.
3. Buyers request a link via `POST /api/v1/models/{id}/download-url`. `SignedDownloadController` verifies an active non-cancelled order (or `staff`/`admin` role) and returns a 15-minute `URL::temporarySignedRoute(...)` URL.
4. `GET /api/v1/downloads/{model}/stream` validates the HMAC signature and expiration via Laravel's `signed` middleware and streams bytes with `Content-Type: application/octet-stream`, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, no-store`.
