<div align="center">
  <img src="./assets/banner.svg" alt="3DMS — Modular 3D Model Storefront & Manufacturing Lifecycle" width="100%" />

  <br />

  [![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?style=flat-square&logo=laravel&logoColor=white)](https://laravel.com)
  [![Next.js 16](https://img.shields.io/badge/Next.js-16-09090b?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
  [![Three.js](https://img.shields.io/badge/Three.js-WebGL-06b6d4?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
  [![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](../docker/docker-compose.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](../LICENSE)
</div>

---

**3DMS (3D Management System)** is an end-to-end, security-hardened **3D model storefront, interactive WebGL mesh inspector, custom print quoting engine, and manufacturing lifecycle platform** built on a modular **Laravel 13** REST API and a dark-mode **Next.js 16 + Three.js** client.

## Highlights

- **Interactive Three.js WebGL 3D Viewport** — Inspect 6 engineering catalog meshes or drag-and-drop real `.stl` / `.glb` files directly in the browser with wireframe toggle, live filament material swatches, studio 3-point lighting, and strict WebGL GPU memory disposal.
- **Instant Custom Mesh Quoting (`/quote`)** — Client-side binary/ASCII STL & GLB parser extracts bounding box, triangle count, and mesh volume (`cm³`) in memory to compute weight, print time, and batch-discounted pricing synchronized 1:1 with the Laravel `PricingCalculatorService`.
- **Zero-Trust 3D File Security** — `AssetSecurityService` validates binary magic bytes (`glTF`, binary/ASCII STL invariants, OPC `.3mf` ZIP manifest + Zip-Slip guard), rejects disguised scripts/executables, and stores verified files outside `public/` using UUID filenames.
- **HMAC Temporary Signed Asset Delivery** — Licensed `.stl` / `.3mf` / `.glb` source files stream strictly via ownership-verified, 15-minute signed URLs (`POST /api/v1/models/{id}/download-url`).
- **Atomic Filament Spool & Immutable Order Snapshots** — Placing a physical print order deducts filament grams inside a DB transaction (`lockForUpdate`), freezes `model_snapshot` & `filament_snapshot` JSON on every line item, and tracks the 6-stage print funnel (`Pending → Slicing → Printing → Post-Processing → Shipped → Delivered`).
- **Admin Operations Center (`/admin`)** — Real-time telemetry KPIs, 1-click order stage progression, 3D catalog CRUD, filament spool restock/low-stock alerts, and custom quote approval queue.
- **Zero-Setup Demo Mode** — Runs connected to the live Laravel API or standalone with built-in demo data for instant evaluation.

## Live Product Preview

<div align="center">
  <img src="./assets/demo.gif" alt="3DMS Interactive WebGL 3D Storefront, Quoting & Operations Demo" width="100%" />
</div>

## Architecture

<div align="center">
  <img src="./assets/architecture.svg" alt="3DMS System Topology" width="100%" />
</div>

## Quick Start (Local — Zero External DB Required)

### 1. Start the Laravel 13 Modular API (`apps/server`)

```bash
cd apps/server
cp .env.example .env
composer install
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve --port=8000
```

> Seeded demo accounts:
> - **Admin:** `admin@3dms.dev` / `Admin3dms!2026`
> - **Operator (Staff):** `operator@3dms.dev` / `Operator3dms!2026`
> - **Customer:** `customer@3dms.dev` / `Customer3dms!2026`

### 2. Start the Next.js 16 Storefront (`apps/client`)

```bash
cd apps/client
npm install
npm run dev
```

Open **`http://localhost:3000`** for the storefront, **`/quote`** for custom mesh quoting, **`/portal`** for customer order tracking & signed downloads, and **`/admin`** for studio operations.

### 3. Docker Compose (Full Stack: Nginx + PHP 8.4 + Next.js 16 + MySQL 8 + Redis 7)

```bash
cd docker
cp .env.docker.example .env
docker compose up -d --build
```

## AI Agent Ready Prompt

Copy and paste this prompt into Claude Code, Codex, Cursor, or Antigravity to inspect and boot the workspace automatically:

```text
Inspect https://github.com/beydah/3dms (read docs/README.md, docs/ARCHITECTURE.md, and docs/STACK.md).
Set up apps/server with SQLite (composer install, key:generate, migrate --seed, php artisan test)
and apps/client (npm install, npm test, npm run typecheck, npm run build).
Report test results and confirm /api/v1/health and http://localhost:3000 are operational.
```

## Documentation Index

| Document | Scope |
| --- | --- |
| [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) | Monorepo layout, Laravel modular domains, database schema, order snapshot & signed download flows |
| [`docs/STACK.md`](./STACK.md) | Complete technology stack, `/api/v1/*` endpoint contract, `@3dms/shared` pricing engine, and test commands |
| [`docs/SECURITY.md`](./SECURITY.md) | Magic-byte inspection, Zip-Slip protection, private UUID storage, SHA-256 Bearer RBAC, rate limits, and disclosure policy |
| [`docs/CHANGELOG.md`](./CHANGELOG.md) | Release history and milestones |

## Contributing

1. Fork the repository and create a feature branch off `main`.
2. Ensure backend tests pass (`cd apps/server && php artisan test`) and client checks pass (`cd apps/client && npm test && npm run lint && npm run typecheck && npm run build`).
3. Open a pull request describing the change and any API/schema impact.

## License

Released under the [MIT License](../LICENSE).
