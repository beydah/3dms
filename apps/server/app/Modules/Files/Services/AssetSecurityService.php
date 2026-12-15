<?php

declare(strict_types=1);

namespace App\Modules\Files\Services;

use App\Enums\ApiErrorCode;
use App\Enums\AssetFormat;
use App\Exceptions\DomainException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use ZipArchive;

class AssetSecurityService
{
    private const STORAGE_DISK = 'local';

    private const MAX_UPLOAD_BYTES = 52_428_800; // 50 MB

    /**
     * Validate binary magic bytes & store an uploaded 3D mesh on the private disk under a UUID name.
     *
     * @return array{
     *     format: AssetFormat,
     *     path: string,
     *     original_name: string,
     *     sha256: string,
     *     size_bytes: int,
     *     triangle_count: int
     * }
     */
    public function inspectAndStore(UploadedFile $file, string $directory = 'models'): array
    {
        $size = (int) $file->getSize();

        if ($size <= 0 || $size > self::MAX_UPLOAD_BYTES) {
            throw new DomainException(
                'Uploaded 3D file exceeds the 50 MB limit or is empty.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $extension = strtolower($file->getClientOriginalExtension());
        $format = AssetFormat::tryFrom($extension);

        if ($format === null) {
            throw new DomainException(
                'Unsupported 3D asset extension. Only .stl, .3mf, and .glb files are allowed.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $realPath = $file->getRealPath();
        if ($realPath === false || ! is_readable($realPath)) {
            throw new DomainException(
                'Unable to inspect uploaded 3D file.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $bytes = file_get_contents($realPath);
        if (! is_string($bytes) || $bytes === '') {
            throw new DomainException(
                'Uploaded 3D file could not be read.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $triangleCount = $this->assertValidSignature($bytes, $format, $realPath);

        $safeDirectory = trim($directory, '/');
        $storedPath = sprintf('%s/%s.%s', $safeDirectory, (string) Str::uuid(), $format->value);
        $sha256 = hash('sha256', $bytes);

        Storage::disk(self::STORAGE_DISK)->put($storedPath, $bytes);

        return [
            'format' => $format,
            'path' => $storedPath,
            'original_name' => $this->sanitizeFilename($file->getClientOriginalName(), $format),
            'sha256' => $sha256,
            'size_bytes' => strlen($bytes),
            'triangle_count' => $triangleCount,
        ];
    }

    /**
     * Store a verified generated binary STL asset on the private disk (used by seeder and tests).
     *
     * @return array{path: string, sha256: string, size_bytes: int, triangle_count: int}
     */
    public function storeGeneratedBinaryStl(string $headerLabel, int $triangles = 12, string $directory = 'models'): array
    {
        $bytes = self::buildValidBinaryStl($headerLabel, $triangles);
        $storedPath = sprintf('%s/%s.stl', trim($directory, '/'), (string) Str::uuid());

        Storage::disk(self::STORAGE_DISK)->put($storedPath, $bytes);

        return [
            'path' => $storedPath,
            'sha256' => hash('sha256', $bytes),
            'size_bytes' => strlen($bytes),
            'triangle_count' => $triangles,
        ];
    }

    /**
     * Build a structurally valid binary STL payload (80-byte header + uint32 count + 50 bytes/triangle).
     */
    public static function buildValidBinaryStl(string $headerLabel = '3DMS Studio Mesh', int $triangles = 12): string
    {
        $header = str_pad(substr($headerLabel, 0, 80), 80, "\0");
        $body = pack('V', $triangles);

        for ($i = 0; $i < $triangles; $i++) {
            $offset = (float) $i * 0.5;
            // Normal (3 floats) + Vertex1 (3 floats) + Vertex2 (3 floats) + Vertex3 (3 floats) + Attribute uint16
            $body .= pack(
                'g12v',
                0.0, 0.0, 1.0,
                0.0 + $offset, 0.0, 0.0,
                10.0 + $offset, 0.0, 0.0,
                5.0 + $offset, 10.0, 5.0,
                0,
            );
        }

        return $header.$body;
    }

    public function deleteIfExists(?string $path): void
    {
        if (is_string($path) && $path !== '' && Storage::disk(self::STORAGE_DISK)->exists($path)) {
            Storage::disk(self::STORAGE_DISK)->delete($path);
        }
    }

    public function assertValidSignature(string $bytes, AssetFormat $format, ?string $realPath = null): int
    {
        // Reject obvious executable or script headers regardless of extension
        $disallowedPrefixes = ['<?php', '<!DOCTYPE', '<html', '<script', 'MZ', "\x7FELF"];
        foreach ($disallowedPrefixes as $prefix) {
            if (str_starts_with(ltrim($bytes), $prefix)) {
                throw new DomainException(
                    'Security check failed: disguised executable or script payload rejected.',
                    ApiErrorCode::InvalidAssetSignature,
                    422,
                );
            }
        }

        return match ($format) {
            AssetFormat::GLB => $this->validateGlb($bytes),
            AssetFormat::STL => $this->validateStl($bytes),
            AssetFormat::THREEMF => $this->validateThreeMf($bytes, $realPath),
        };
    }

    private function validateGlb(string $bytes): int
    {
        $length = strlen($bytes);
        if ($length < 20) {
            throw new DomainException(
                'Invalid GLB file: header is truncated.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $header = unpack('a4magic/Vversion/VtotalLength', substr($bytes, 0, 12));
        if (
            ! is_array($header)
            || ($header['magic'] ?? '') !== 'glTF'
            || (int) ($header['version'] ?? 0) !== 2
            || (int) ($header['totalLength'] ?? 0) !== $length
        ) {
            throw new DomainException(
                'Invalid GLB binary signature: expected glTF v2 magic header and exact byte length.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        return 0;
    }

    private function validateStl(string $bytes): int
    {
        $length = strlen($bytes);

        // Check binary STL: 80-byte header + 4-byte triangle count + 50 bytes per triangle
        if ($length >= 84) {
            $countUnpacked = unpack('Vcount', substr($bytes, 80, 4));
            $triangleCount = is_array($countUnpacked) ? (int) ($countUnpacked['count'] ?? 0) : 0;
            $expectedLength = 84 + ($triangleCount * 50);

            if ($triangleCount > 0 && $expectedLength === $length) {
                return $triangleCount;
            }
        }

        // Fallback: validate ASCII STL
        if (str_contains($bytes, "\0")) {
            throw new DomainException(
                'Invalid STL binary payload: triangle count does not match file size.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $trimmed = ltrim($bytes);
        $hasSolid = str_starts_with(strtolower($trimmed), 'solid');
        $hasFacet = stripos($trimmed, 'facet normal') !== false;
        $hasEndSolid = stripos($trimmed, 'endsolid') !== false;

        if (! ($hasSolid && $hasFacet && $hasEndSolid)) {
            throw new DomainException(
                'Invalid STL file: neither a valid binary STL nor a valid ASCII STL structure.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        return max(1, substr_count(strtolower($trimmed), 'facet normal'));
    }

    private function validateThreeMf(string $bytes, ?string $realPath): int
    {
        // 3MF is an OPC ZIP package starting with PK\x03\x04 containing 3D/3dmodel.model
        if (strlen($bytes) < 30 || ! str_starts_with($bytes, "PK\x03\x04")) {
            throw new DomainException(
                'Invalid 3MF signature: expected OPC ZIP magic header.',
                ApiErrorCode::InvalidAssetSignature,
                422,
            );
        }

        $zipPath = $realPath;
        $tempFile = null;

        if ($zipPath === null || ! is_file($zipPath)) {
            $tempFile = tempnam(sys_get_temp_dir(), '3dms_3mf_');
            if ($tempFile === false) {
                throw new DomainException(
                    'Unable to inspect 3MF archive.',
                    ApiErrorCode::InvalidAssetSignature,
                    422,
                );
            }
            file_put_contents($tempFile, $bytes);
            $zipPath = $tempFile;
        }

        try {
            $zip = new ZipArchive;
            $opened = $zip->open($zipPath);
            if ($opened !== true) {
                throw new DomainException(
                    'Invalid 3MF archive: ZIP container could not be opened.',
                    ApiErrorCode::InvalidAssetSignature,
                    422,
                );
            }

            $hasModelEntry = false;
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $entryName = $zip->getNameIndex($i);
                if (! is_string($entryName)) {
                    continue;
                }

                // Prevent Zip Slip traversal inside uploaded 3MF archives
                if (str_contains($entryName, '..') || str_starts_with($entryName, '/')) {
                    $zip->close();
                    throw new DomainException(
                        'Security check failed: unsafe path traversal inside 3MF archive.',
                        ApiErrorCode::InvalidAssetSignature,
                        422,
                    );
                }

                if (strtolower($entryName) === '3d/3dmodel.model') {
                    $hasModelEntry = true;
                }
            }

            $zip->close();

            if (! $hasModelEntry) {
                throw new DomainException(
                    'Invalid 3MF archive: missing required 3D/3dmodel.model manifest.',
                    ApiErrorCode::InvalidAssetSignature,
                    422,
                );
            }
        } finally {
            if ($tempFile !== null && is_file($tempFile)) {
                @unlink($tempFile);
            }
        }

        return 0;
    }

    private function sanitizeFilename(string $rawName, AssetFormat $format): string
    {
        $base = pathinfo($rawName, PATHINFO_FILENAME);
        $clean = preg_replace('/[^a-zA-Z0-9._-]+/', '-', $base) ?? 'model';
        $clean = trim($clean, '-.');

        if ($clean === '') {
            $clean = 'model';
        }

        return mb_substr($clean, 0, 120).'.'.$format->value;
    }
}
