<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Models;

use App\Enums\AssetFormat;
use Database\Factories\Model3DFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Table('models_3d')]
#[Fillable([
    'slug',
    'title',
    'summary',
    'description',
    'category',
    'asset_format',
    'asset_path',
    'asset_original_name',
    'asset_sha256',
    'asset_size_bytes',
    'preview_preset',
    'base_price_cents',
    'digital_price_cents',
    'estimated_weight_grams',
    'estimated_print_minutes',
    'dimensions_x_mm',
    'dimensions_y_mm',
    'dimensions_z_mm',
    'triangle_count',
    'is_featured',
    'is_published',
    'downloads_count',
])]
class Model3D extends Model
{
    /** @use HasFactory<Model3DFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'asset_format' => AssetFormat::class,
            'asset_size_bytes' => 'integer',
            'base_price_cents' => 'integer',
            'digital_price_cents' => 'integer',
            'estimated_weight_grams' => 'integer',
            'estimated_print_minutes' => 'integer',
            'dimensions_x_mm' => 'float',
            'dimensions_y_mm' => 'float',
            'dimensions_z_mm' => 'float',
            'triangle_count' => 'integer',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'downloads_count' => 'integer',
        ];
    }

    protected static function newFactory(): Model3DFactory
    {
        return Model3DFactory::new();
    }

    /**
     * @return array<string, mixed>
     */
    public function toOrderSnapshot(): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'category' => $this->category,
            'asset_format' => $this->asset_format->value,
            'preview_preset' => $this->preview_preset,
            'base_price_cents' => $this->base_price_cents,
            'digital_price_cents' => $this->digital_price_cents,
            'estimated_weight_grams' => $this->estimated_weight_grams,
            'dimensions_mm' => [
                'x' => $this->dimensions_x_mm,
                'y' => $this->dimensions_y_mm,
                'z' => $this->dimensions_z_mm,
            ],
        ];
    }
}
