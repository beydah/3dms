<?php

declare(strict_types=1);

namespace App\Modules\Orders\Resources;

use App\Modules\Auth\Resources\UserResource;
use App\Modules\Orders\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value,
            'allowed_next_statuses' => array_map(
                static fn ($status): string => $status->value,
                $this->status->allowedNextStatuses(),
            ),
            'fulfillment_type' => $this->fulfillment_type,
            'subtotal_cents' => $this->subtotal_cents,
            'shipping_cents' => $this->shipping_cents,
            'total_cents' => $this->total_cents,
            'currency' => $this->currency,
            'shipping_address' => $this->shipping_address,
            'notes' => $this->notes,
            'status_history' => $this->status_history ?? [],
            'customer' => $this->whenLoaded(
                'user',
                fn () => (new UserResource($this->user))->resolve(),
            ),
            'items' => $this->whenLoaded(
                'items',
                fn () => OrderItemResource::collection($this->items)->resolve(),
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
