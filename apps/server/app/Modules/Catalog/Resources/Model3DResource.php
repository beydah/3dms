<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Resources;

use App\Modules\Catalog\Models\Model3D;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Model3D
 */
class Model3DResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'summary' => $this->summary,
            'description' => $this->description,
            'category' => $this->category,
            'asset_format' => $this->asset_format->value,
            'has_downloadable_asset' => ! empty($this->asset_path),
            'asset_size_bytes' => $this->asset_size_bytes,
            'preview_preset' => $this->preview_preset,
            'base_price_cents' => $this->base_price_cents,
            'digital_price_cents' => $this->digital_price_cents,
            'estimated_weight_grams' => $this->estimated_weight_grams,
            'estimated_print_minutes' => $this->estimated_print_minutes,
            'dimensions_mm' => [
                'x' => $this->dimensions_x_mm,
                'y' => $this->dimensions_y_mm,
                'z' => $this->dimensions_z_mm,
            ],
            'triangle_count' => $this->triangle_count,
            'is_featured' => $this->is_featured,
            'is_published' => $this->is_published,
            'downloads_count' => $this->downloads_count,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
