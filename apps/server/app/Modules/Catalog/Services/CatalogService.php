<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Services;

use App\Enums\AssetFormat;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Files\Services\AssetSecurityService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class CatalogService
{
    public function __construct(
        private readonly AssetSecurityService $assetSecurity,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Model3D
    {
        $slug = isset($data['slug']) && is_string($data['slug']) && $data['slug'] !== ''
            ? $data['slug']
            : $this->generateUniqueSlug((string) $data['title']);

        return Model3D::query()->create([
            ...$data,
            'slug' => $slug,
            'asset_format' => $data['asset_format'] ?? AssetFormat::STL,
            'preview_preset' => $data['preview_preset'] ?? 'precision-gear',
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Model3D $model, array $data): Model3D
    {
        $model->update($data);

        return $model->fresh();
    }

    public function attachAsset(Model3D $model, UploadedFile $file): Model3D
    {
        $stored = $this->assetSecurity->inspectAndStore($file, 'models');
        $previousPath = $model->asset_path;

        $model->update([
            'asset_format' => $stored['format'],
            'asset_path' => $stored['path'],
            'asset_original_name' => $stored['original_name'],
            'asset_sha256' => $stored['sha256'],
            'asset_size_bytes' => $stored['size_bytes'],
            'triangle_count' => $stored['triangle_count'] > 0 ? $stored['triangle_count'] : $model->triangle_count,
        ]);

        if ($previousPath && $previousPath !== $stored['path']) {
            $this->assetSecurity->deleteIfExists($previousPath);
        }

        return $model->fresh();
    }

    public function delete(Model3D $model): void
    {
        $this->assetSecurity->deleteIfExists($model->asset_path);
        $model->delete();
    }

    private function generateUniqueSlug(string $title): string
    {
        $base = Str::slug($title);
        $base = $base !== '' ? $base : 'model-3d';
        $candidate = $base;
        $counter = 2;

        while (Model3D::query()->where('slug', $candidate)->exists()) {
            $candidate = sprintf('%s-%d', $base, $counter);
            $counter++;
        }

        return $candidate;
    }
}
