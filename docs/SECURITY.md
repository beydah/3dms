# Security Policy & Architecture

3DMS treats every uploaded 3D mesh, API token, and digital download as untrusted by default. Security controls are enforced across Nginx, Laravel 13, and Next.js 16.

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.x` (`main`) | Yes |
| `< 1.0` | No |

## Defense-in-Depth Controls

### 1. Strict 3D Asset Binary Magic-Byte Validation

Both the browser mesh inspector (`apps/client/lib/stl-inspector.ts`) and server-side `AssetSecurityService` enforce strict format verification before any file is accepted:

- **Extension allowlist:** Strictly `.stl`, `.3mf`, `.glb` (max 50 MB).
- **Executable / script signature rejection:** Immediately blocks payloads starting with `<?php`, `<html`, `<!DOCTYPE`, `<script`, `MZ` (PE/EXE), or `\x7FELF`.
- **Binary STL invariant:** Verifies 80-byte header + 4-byte little-endian triangle count satisfies `84 + (triangleCount * 50) === byteLength`.
- **ASCII STL validation:** Verifies non-binary text containing `solid`, `facet normal`, and `endsolid`.
- **GLB v2 header validation:** Verifies `glTF` magic bytes, version `2`, and exact total byte length match.
- **3MF OPC container & Zip-Slip guard:** Verifies `PK\x03\x04` ZIP signature, confirms required `3D/3dmodel.model` manifest exists, and rejects any archive entry containing `..` or leading `/`.

### 2. Private UUID Storage & Temporary Signed Downloads

- Uploaded source meshes are renamed to cryptographically random UUIDs and stored on the `local` private disk (`storage/app/private/`), never inside `public/`.
- Downloading requires `POST /api/v1/models/{id}/download-url`, which checks that the authenticated caller either owns a non-cancelled order for that model or holds `staff`/`admin` role.
- Download streams use Laravel's HMAC-signed temporary URLs (`SIGNED_DOWNLOAD_TTL_MINUTES=15`) with `Content-Type: application/octet-stream`, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, no-store, max-age=0`.

### 3. Authentication, RBAC & Rate Limiting

- API tokens are generated with 256 bits of CSPRNG entropy (`random_bytes(32)`) and stored solely as SHA-256 hashes in `api_tokens`.
- Role-based access control (`EnsureRole`) enforces `customer`, `staff`, and `admin` boundaries across all protected endpoints.
- Named rate limiters throttle abuse: `api` (120/min), `auth` (15/min), `uploads` (10/min), `downloads` (20/min).
- CORS (`config/cors.php`) explicitly restricts origins via `CORS_ALLOWED_ORIGINS` without wildcard `*`.

### 4. Mass-Assignment, N+1 & HTTP Hardening

- Every API mutation uses dedicated `FormRequest` classes (`$request->validated()`); raw `$request->all()` is prohibited.
- `Model::preventLazyLoading(! $this->app->isProduction())` prevents accidental N+1 query leaks during development and CI.
- Both Next.js (`next.config.ts`) and Nginx (`docker/nginx/conf.d/default.conf`) emit `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

1. Use GitHub's **Private Vulnerability Reporting** under the repository's **Security** tab, or email the maintainer via [beydahsaglam.com](https://beydahsaglam.com).
2. Include reproduction steps, affected endpoint/component, and suggested remediation if available.
3. You will receive an acknowledgement within 48 hours and a coordinated fix timeline.
