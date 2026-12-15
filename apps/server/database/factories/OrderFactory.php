<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\OrderStatus;
use App\Models\User;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    protected $model = Order::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_number' => '3DMS-'.strtoupper(Str::random(8)),
            'user_id' => User::factory(),
            'status' => OrderStatus::Pending,
            'fulfillment_type' => 'physical_print',
            'subtotal_cents' => 4500,
            'shipping_cents' => 990,
            'total_cents' => 5490,
            'currency' => 'USD',
            'shipping_address' => [
                'recipient' => fake()->name(),
                'line1' => fake()->streetAddress(),
                'city' => fake()->city(),
                'country' => 'US',
                'postal_code' => fake()->postcode(),
            ],
            'notes' => null,
            'status_history' => [[
                'status' => OrderStatus::Pending->value,
                'note' => 'Order created.',
                'changed_by' => 'System',
                'timestamp' => now()->toIso8601String(),
            ]],
        ];
    }
}
