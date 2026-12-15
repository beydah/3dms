# Tech Stack & API Reference

## Core Stack

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| **Backend API** | Laravel + PHP | Laravel 13 (`^13.0`), PHP 8.3+ / 8.4 / 8.5 |
| **Frontend App** | Next.js + React + TypeScript | Next.js 16 (`^16.5.2`), React 19, strict TS |
| **3D Engine** | Three.js WebGL | `three` (`^0.187.0`), `OrbitControls`, `STLLoader`, `GLTFLoader` |
| **Styling** | Tailwind CSS v4 | Obsidian `#09090b` dark canvas, Inter + JetBrains Mono |
| **State & Validation** | Zustand 5 + Zod 4 | Client cart/session stores + schema validation |
| **Database** | SQLite / MySQL 8.0 | Zero-setup SQLite local default, MySQL 8 in Docker |
| **Cache / Proxy** | Redis 7 + Nginx 1.27 | Rate limiting + hardened reverse proxy (`64M` uploads) |
| **Testing** | PHPUnit 12 + Node Test Runner | Laravel Feature/Security tests + Client unit tests |

## REST API Reference (`/api/v1`)

### Public Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Database + private storage liveness probe |
| `GET` | `/api/v1/models` | Filterable 3D model catalog (`category`, `format`, `featured`, `search`, `per_page`) |
| `GET` | `/api/v1/models/{slugOrId}` | Single 3D model detail by slug or numeric ID |
| `GET` | `/api/v1/filaments` | Active filament spools & pricing (`material`, `include_inactive`) |
| `POST` | `/api/v1/quotes` | Submit custom 3D print quote (JSON or `multipart/form-data` with `.stl`/`.glb`/`.3mf`) |
| `POST` | `/api/v1/auth/register` | Register a `customer` account and issue Bearer token |
| `POST` | `/api/v1/auth/login` | Authenticate credentials and issue Bearer token |
| `GET` | `/api/v1/downloads/{model}/stream` | Stream private 3D asset (protected by Laravel `signed` middleware) |

### Authenticated Customer Endpoints (`Authorization: Bearer <token>`)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/auth/me` | Current authenticated user profile |
| `POST` | `/api/v1/auth/logout` | Revoke active API token immediately |
| `GET` | `/api/v1/orders` | List caller's orders (or all orders for `staff`/`admin`) |
| `POST` | `/api/v1/orders` | Place physical print or digital license order (atomic stock lock) |
| `GET` | `/api/v1/orders/{order}` | View single order details & immutable snapshots |
| `GET` | `/api/v1/quotes` | List caller's custom quotes (or all quotes for `staff`/`admin`) |
| `POST` | `/api/v1/models/{model}/download-url` | Generate 15-minute HMAC temporary signed download URL |

### Operations & Admin Endpoints (`role:admin,staff` / `role:admin`)

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/admin/metrics` | `admin`, `staff` | Revenue, active prints, low-stock count, funnel breakdown |
| `PATCH` | `/api/v1/orders/{order}/status` | `admin`, `staff` | Advance production stage with audit trail note |
| `PATCH` | `/api/v1/filaments/{filament}/stock` | `admin`, `staff` | Adjust spool stock grams (`delta_grams`) |
| `PATCH` | `/api/v1/quotes/{quote}/review` | `admin`, `staff` | Approve/reject custom quote & override price/notes |
| `POST` | `/api/v1/models` | `admin` | Create new 3D catalog model |
| `PATCH` | `/api/v1/models/{model}` | `admin` | Update 3D catalog model metadata |
| `DELETE` | `/api/v1/models/{model}` | `admin` | Delete 3D model and clean up private asset |
| `POST` | `/api/v1/models/{model}/asset` | `admin` | Attach magic-byte verified `.stl`/`.3mf`/`.glb` file |
| `POST` | `/api/v1/filaments` | `admin` | Add new filament spool to catalog |

## Environment Variables

### Backend (`apps/server/.env`)

```ini
APP_NAME="3DMS Studio API"
APP_URL=http://localhost:8000
DB_CONNECTION=sqlite
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
SIGNED_DOWNLOAD_TTL_MINUTES=15
MAX_3D_UPLOAD_KB=51200
```

### Frontend (`apps/client/.env.local`)

```ini
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

## Verification & Quality Commands

```bash
# Laravel 13 Feature & Security Tests
cd apps/server
php artisan test

# Next.js 16 Client Unit Tests, Lint, Typecheck & Production Build
cd apps/client
npm test
npm run lint
npm run typecheck
npm run build
```
