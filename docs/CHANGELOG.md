# Changelog

All notable changes to **3DMS (3D Management System)** are documented in this file.

## [1.0.0] — 2026-12-15

### Added
- **Laravel 13 Modular REST API (`apps/server`):**
  - Domain modules: `Auth`, `Catalog`, `Filaments`, `Files`, `Health`, `Orders`, `Quotes`.
  - SHA-256 hashed Bearer API token authentication with RBAC (`customer`, `staff`, `admin`) and immediate token revocation.
  - `AssetSecurityService` with binary magic-byte inspection for `.stl` (binary & ASCII), `.glb` v2, and `.3mf` OPC ZIP (with Zip-Slip guard) plus private UUID storage.
  - `SignedDownloadController` issuing ownership-verified 15-minute HMAC temporary signed asset URLs.
  - Atomic `OrderService` with immutable `model_snapshot` / `filament_snapshot` JSON, transactional filament gram stock lock & deduction, stock restoration on early cancellation, and 6-stage state machine validation.
  - Authoritative `PricingCalculatorService` for catalog print configuration and custom volume-based batch quotes.
  - Complete SQLite zero-setup migrations (`up`/`down`), model factories, `DatabaseSeeder` (6 catalog models with generated binary `.stl` vault files, 6 filaments, demo orders & quotes), and PHPUnit feature & security test suite.
- **Next.js 16 Dark Storefront & Three.js WebGL Studio (`apps/client`):**
  - Obsidian `#09090b` studio interface with Inter + JetBrains Mono typography and `tabular-nums` precision readouts.
  - Interactive `ThreeViewport` (`next/dynamic` `ssr: false`) featuring 6 procedural 3D meshes, live drag-and-drop `.stl`/`.glb` rendering, wireframe/orbit controls, live filament swatches, and full GPU disposal.
  - End-to-end App Router pages: Storefront (`/`), Model Configurator (`/models/[slug]`), Custom Mesh Quote Inspector (`/quote`), Customer Portal & Signed Vault (`/portal`), and Admin Operations Center (`/admin`).
  - Shared `@3dms/shared` domain contracts and pricing engine synchronized with backend math plus Node unit tests for pricing & client STL/GLB inspection.
- **Infrastructure & Documentation:**
  - Hardened `docker/docker-compose.yml` (healthchecks, MySQL 8, Redis 7, PHP 8.4, Node 24) and Nginx 1.27 proxy (`client_max_body_size 64M`, security headers, `/api` routing fix).
  - Consolidated documentation into 5 canonical `docs/*.md` files with Matte Carbon `banner.svg` and `architecture.svg`.

### Security
- Upgraded `apps/server` Composer dependencies, `apps/server/package.json` (`axios`), and `apps/client` Next.js 16.5.2 stack to eliminate open Dependabot vulnerability alerts.
- Enforced strict CORS allowlist, named API/auth/upload/download rate limiters, and hardened security headers across Nginx and Next.js.
