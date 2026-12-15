<?php

declare(strict_types=1);

namespace App\Modules\Orders\Services;

use App\Enums\ApiErrorCode;
use App\Enums\OrderStatus;
use App\Enums\QuoteStatus;
use App\Exceptions\DomainException;
use App\Models\User;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Orders\Models\Order;
use App\Modules\Quotes\Models\Quote;
use App\Modules\Quotes\Services\PricingCalculatorService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderService
{
    private const FLAT_SHIPPING_CENTS = 990;

    private const FREE_SHIPPING_THRESHOLD_CENTS = 12000;

    public function __construct(
        private readonly PricingCalculatorService $pricingCalculator,
    ) {}

    /**
     * Create an order atomically with immutable model/filament snapshots and filament gram reservation.
     *
     * @param  array<string, mixed>  $payload
     */
    public function placeOrder(User $user, array $payload): Order
    {
        $fulfillmentType = (string) $payload['fulfillment_type'];
        $rawItems = $payload['items'];

        return DB::transaction(function () use ($user, $payload, $fulfillmentType, $rawItems): Order {
            $modelIds = array_unique(array_map(static fn (array $item): int => (int) $item['model_3d_id'], $rawItems));
            $filamentIds = array_values(array_unique(array_filter(array_map(
                static fn (array $item): ?int => isset($item['filament_id']) ? (int) $item['filament_id'] : null,
                $rawItems,
            ))));

            $models = Model3D::query()->whereIn('id', $modelIds)->get()->keyBy('id');
            $filaments = $filamentIds !== []
                ? Filament::query()->whereIn('id', $filamentIds)->lockForUpdate()->get()->keyBy('id')
                : collect();

            $subtotalCents = 0;
            $preparedItems = [];
            $filamentDemand = [];

            foreach ($rawItems as $line) {
                $model = $models->get((int) $line['model_3d_id']);
                if (! $model instanceof Model3D || ! $model->is_published) {
                    throw new DomainException(
                        'One or more selected 3D models are no longer available.',
                        ApiErrorCode::NotFound,
                        404,
                    );
                }

                $quantity = (int) $line['quantity'];
                $scalePercent = (int) ($line['scale_percent'] ?? 100);
                $infillPercent = (int) ($line['infill_percent'] ?? 20);
                $layerHeightMm = (float) ($line['layer_height_mm'] ?? 0.20);

                $filament = null;
                $unitWeightGrams = 0;

                if ($fulfillmentType === 'digital_download') {
                    $unitPriceCents = $model->digital_price_cents;
                } else {
                    $filament = $filaments->get((int) ($line['filament_id'] ?? 0));
                    if (! $filament instanceof Filament || ! $filament->is_active) {
                        throw new DomainException(
                            'Selected filament material is unavailable.',
                            ApiErrorCode::ValidationError,
                            422,
                        );
                    }

                    $calc = $this->pricingCalculator->calculateModelPrintPrice(
                        basePriceCents: $model->base_price_cents,
                        baseWeightGrams: $model->estimated_weight_grams,
                        basePrintMinutes: $model->estimated_print_minutes,
                        filamentPricePerGramCents: $filament->price_per_gram_cents,
                        scalePercent: $scalePercent,
                        infillPercent: $infillPercent,
                        layerHeightMm: $layerHeightMm,
                    );

                    $unitWeightGrams = $calc['estimated_weight_grams'];
                    $unitPriceCents = $calc['unit_price_cents'];
                    $filamentDemand[$filament->id] = ($filamentDemand[$filament->id] ?? 0) + ($unitWeightGrams * $quantity);
                }

                $lineTotalCents = $unitPriceCents * $quantity;
                $subtotalCents += $lineTotalCents;

                $preparedItems[] = [
                    'model_3d_id' => $model->id,
                    'filament_id' => $filament?->id,
                    'quantity' => $quantity,
                    'scale_percent' => $scalePercent,
                    'infill_percent' => $infillPercent,
                    'layer_height_mm' => $layerHeightMm,
                    'estimated_weight_grams' => $unitWeightGrams * $quantity,
                    'unit_price_cents' => $unitPriceCents,
                    'line_total_cents' => $lineTotalCents,
                    'model_snapshot' => $model->toOrderSnapshot(),
                    'filament_snapshot' => $filament?->toOrderSnapshot(),
                ];
            }

            // Deduct filament stock atomically
            foreach ($filamentDemand as $filamentId => $gramsRequired) {
                /** @var Filament $filament */
                $filament = $filaments->get($filamentId);
                if ($filament->stock_grams < $gramsRequired) {
                    throw new DomainException(
                        sprintf(
                            'Insufficient %s stock: %dg required, %dg available.',
                            $filament->name,
                            $gramsRequired,
                            $filament->stock_grams,
                        ),
                        ApiErrorCode::InsufficientStock,
                        422,
                        [
                            'filament_id' => $filament->id,
                            'required_grams' => $gramsRequired,
                            'available_grams' => $filament->stock_grams,
                        ],
                    );
                }

                $filament->decrement('stock_grams', $gramsRequired);
            }

            $shippingCents = $fulfillmentType === 'digital_download' || $subtotalCents >= self::FREE_SHIPPING_THRESHOLD_CENTS
                ? 0
                : self::FLAT_SHIPPING_CENTS;

            $initialStatus = $fulfillmentType === 'digital_download'
                ? OrderStatus::Delivered
                : OrderStatus::Pending;

            $order = Order::query()->create([
                'order_number' => '3DMS-'.strtoupper(Str::random(8)),
                'user_id' => $user->id,
                'status' => $initialStatus,
                'fulfillment_type' => $fulfillmentType,
                'subtotal_cents' => $subtotalCents,
                'shipping_cents' => $shippingCents,
                'total_cents' => $subtotalCents + $shippingCents,
                'currency' => 'USD',
                'shipping_address' => $payload['shipping_address'] ?? null,
                'notes' => $payload['notes'] ?? null,
                'status_history' => [[
                    'status' => $initialStatus->value,
                    'note' => $fulfillmentType === 'digital_download'
                        ? 'Digital license unlocked immediately.'
                        : 'Order received and queued for slicing.',
                    'changed_by' => $user->name,
                    'timestamp' => now()->toIso8601String(),
                ]],
            ]);

            $order->items()->createMany($preparedItems);

            return $order->load(['user', 'items']);
        });
    }

    public function transitionStatus(Order $order, OrderStatus $targetStatus, User $actor, ?string $note = null): Order
    {
        if (! $order->status->canTransitionTo($targetStatus)) {
            throw new DomainException(
                sprintf(
                    'Cannot transition order %s from "%s" to "%s".',
                    $order->order_number,
                    $order->status->value,
                    $targetStatus->value,
                ),
                ApiErrorCode::InvalidStatusTransition,
                422,
                [
                    'current_status' => $order->status->value,
                    'allowed_next_statuses' => array_map(
                        static fn (OrderStatus $s): string => $s->value,
                        $order->status->allowedNextStatuses(),
                    ),
                ],
            );
        }

        return DB::transaction(function () use ($order, $targetStatus, $actor, $note): Order {
            $previousStatus = $order->status;

            // Restore reserved filament grams if cancelled before printing starts
            if (
                $targetStatus === OrderStatus::Cancelled
                && in_array($previousStatus, [OrderStatus::Pending, OrderStatus::Slicing], true)
                && $order->fulfillment_type === 'physical_print'
            ) {
                $order->loadMissing('items');
                foreach ($order->items as $item) {
                    if ($item->filament_id && $item->estimated_weight_grams > 0) {
                        Filament::query()
                            ->where('id', $item->filament_id)
                            ->increment('stock_grams', $item->estimated_weight_grams);
                    }
                }
            }

            $history = $order->status_history ?? [];
            $history[] = [
                'status' => $targetStatus->value,
                'note' => $note ?: sprintf('Stage updated to %s.', str_replace('_', ' ', $targetStatus->value)),
                'changed_by' => $actor->name,
                'timestamp' => now()->toIso8601String(),
            ];

            $order->update([
                'status' => $targetStatus,
                'status_history' => $history,
            ]);

            return $order->fresh(['user', 'items']);
        });
    }

    /**
     * Aggregated operational telemetry for the Admin Operations Center.
     *
     * @return array<string, mixed>
     */
    public function getDashboardMetrics(): array
    {
        $orders = Order::query()->select(['status', 'total_cents'])->get();

        $nonCancelled = $orders->filter(static fn (Order $o): bool => $o->status !== OrderStatus::Cancelled);
        $activeProduction = $orders->filter(static fn (Order $o): bool => in_array($o->status, [
            OrderStatus::Pending,
            OrderStatus::Slicing,
            OrderStatus::Printing,
            OrderStatus::PostProcessing,
        ], true));

        $funnel = [];
        foreach (OrderStatus::cases() as $status) {
            $funnel[$status->value] = $orders->where('status', $status)->count();
        }

        $filaments = Filament::query()->where('is_active', true)->get();

        return [
            'total_revenue_cents' => (int) $nonCancelled->sum('total_cents'),
            'total_orders' => $orders->count(),
            'active_production_orders' => $activeProduction->count(),
            'published_models' => Model3D::query()->where('is_published', true)->count(),
            'low_stock_filaments' => $filaments->filter->isLowStock()->count(),
            'total_filament_stock_grams' => (int) $filaments->sum('stock_grams'),
            'pending_quotes' => Quote::query()
                ->whereIn('status', [QuoteStatus::Submitted->value, QuoteStatus::UnderReview->value])
                ->count(),
            'funnel' => $funnel,
        ];
    }
}
