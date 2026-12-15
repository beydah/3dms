<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Resources;

use App\Modules\Filaments\Resources\FilamentResource;
use App\Modules\Quotes\Models\Quote;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Quote
 */
class QuoteResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'quote_number' => $this->quote_number,
            'customer_name' => $this->customer_name,
            'customer_email' => $this->customer_email,
            'project_title' => $this->project_title,
            'asset_format' => $this->asset_format->value,
            'asset_original_name' => $this->asset_original_name,
            'has_uploaded_file' => ! empty($this->asset_path),
            'volume_cm3' => $this->volume_cm3,
            'estimated_weight_grams' => $this->estimated_weight_grams,
            'infill_percent' => $this->infill_percent,
            'layer_height_mm' => $this->layer_height_mm,
            'quantity' => $this->quantity,
            'estimated_price_cents' => $this->estimated_price_cents,
            'estimated_print_minutes' => $this->estimated_print_minutes,
            'status' => $this->status->value,
            'notes' => $this->notes,
            'admin_notes' => $this->admin_notes,
            'filament' => $this->whenLoaded(
                'filament',
                fn () => (new FilamentResource($this->filament))->resolve(),
            ),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
