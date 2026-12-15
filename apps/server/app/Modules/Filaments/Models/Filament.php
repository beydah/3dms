<?php

declare(strict_types=1);

namespace App\Modules\Filaments\Models;

use App\Enums\FilamentMaterial;
use Database\Factories\FilamentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'name',
    'material',
    'brand',
    'color_name',
    'color_hex',
    'diameter_mm',
    'price_per_gram_cents',
    'stock_grams',
    'low_stock_threshold_grams',
    'is_active',
])]
class Filament extends Model
{
    /** @use HasFactory<FilamentFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'material' => FilamentMaterial::class,
            'diameter_mm' => 'float',
            'price_per_gram_cents' => 'integer',
            'stock_grams' => 'integer',
            'low_stock_threshold_grams' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected static function newFactory(): FilamentFactory
    {
        return FilamentFactory::new();
    }

    public function isLowStock(): bool
    {
        return $this->stock_grams <= $this->low_stock_threshold_grams;
    }

    /**
     * @return array<string, mixed>
     */
    public function toOrderSnapshot(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'material' => $this->material->value,
            'brand' => $this->brand,
            'color_name' => $this->color_name,
            'color_hex' => $this->color_hex,
            'price_per_gram_cents' => $this->price_per_gram_cents,
        ];
    }
}
