<?php

declare(strict_types=1);

namespace App\Modules\Filaments\Resources;

use App\Modules\Filaments\Models\Filament;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Filament
 */
class FilamentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'material' => $this->material->value,
            'brand' => $this->brand,
            'color_name' => $this->color_name,
            'color_hex' => $this->color_hex,
            'diameter_mm' => $this->diameter_mm,
            'price_per_gram_cents' => $this->price_per_gram_cents,
            'stock_grams' => $this->stock_grams,
            'low_stock_threshold_grams' => $this->low_stock_threshold_grams,
            'is_low_stock' => $this->isLowStock(),
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
