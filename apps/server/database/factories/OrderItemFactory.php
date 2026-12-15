<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OrderItem>
 */
class OrderItemFactory extends Factory
{
    protected $model = OrderItem::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'model_3d_id' => Model3D::factory(),
            'filament_id' => Filament::factory(),
            'quantity' => 1,
            'scale_percent' => 100,
            'infill_percent' => 20,
            'layer_height_mm' => 0.20,
            'estimated_weight_grams' => 85,
            'unit_price_cents' => 4500,
            'line_total_cents' => 4500,
            'model_snapshot' => [
                'title' => 'Sample Precision Model',
                'slug' => 'sample-precision-model',
                'asset_format' => 'stl',
            ],
            'filament_snapshot' => [
                'name' => 'Matte Carbon PLA',
                'material' => 'PLA',
                'color_hex' => '#18181b',
            ],
        ];
    }
}
