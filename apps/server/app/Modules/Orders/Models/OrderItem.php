<?php

declare(strict_types=1);

namespace App\Modules\Orders\Models;

use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use Database\Factories\OrderItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'order_id',
    'model_3d_id',
    'filament_id',
    'quantity',
    'scale_percent',
    'infill_percent',
    'layer_height_mm',
    'estimated_weight_grams',
    'unit_price_cents',
    'line_total_cents',
    'model_snapshot',
    'filament_snapshot',
])]
class OrderItem extends Model
{
    /** @use HasFactory<OrderItemFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'scale_percent' => 'integer',
            'infill_percent' => 'integer',
            'layer_height_mm' => 'float',
            'estimated_weight_grams' => 'integer',
            'unit_price_cents' => 'integer',
            'line_total_cents' => 'integer',
            'model_snapshot' => 'array',
            'filament_snapshot' => 'array',
        ];
    }

    protected static function newFactory(): OrderItemFactory
    {
        return OrderItemFactory::new();
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<Model3D, $this>
     */
    public function model3d(): BelongsTo
    {
        return $this->belongsTo(Model3D::class, 'model_3d_id');
    }

    /**
     * @return BelongsTo<Filament, $this>
     */
    public function filament(): BelongsTo
    {
        return $this->belongsTo(Filament::class);
    }
}
