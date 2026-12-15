<?php

declare(strict_types=1);

namespace App\Modules\Orders\Resources;

use App\Modules\Orders\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin OrderItem
 */
class OrderItemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'model_3d_id' => $this->model_3d_id,
            'filament_id' => $this->filament_id,
            'quantity' => $this->quantity,
            'scale_percent' => $this->scale_percent,
            'infill_percent' => $this->infill_percent,
            'layer_height_mm' => $this->layer_height_mm,
            'estimated_weight_grams' => $this->estimated_weight_grams,
            'unit_price_cents' => $this->unit_price_cents,
            'line_total_cents' => $this->line_total_cents,
            'model_snapshot' => $this->model_snapshot,
            'filament_snapshot' => $this->filament_snapshot,
        ];
    }
}
