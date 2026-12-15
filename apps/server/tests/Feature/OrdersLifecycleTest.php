<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\FilamentMaterial;
use App\Models\User;
use App\Modules\Auth\Services\AuthService;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrdersLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_order_creates_immutable_snapshot_and_deducts_filament_stock(): void
    {
        $customer = User::factory()->create();
        $token = app(AuthService::class)->issueToken($customer)['token'];

        $model = Model3D::factory()->create([
            'title' => 'Original Gear v1',
            'base_price_cents' => 3000,
            'estimated_weight_grams' => 100,
            'estimated_print_minutes' => 120,
        ]);

        $filament = Filament::factory()->create([
            'name' => 'Obsidian PLA',
            'material' => FilamentMaterial::PLA,
            'price_per_gram_cents' => 6,
            'stock_grams' => 1000,
        ]);

        $orderRes = $this->withToken($token)->postJson('/api/v1/orders', [
            'fulfillment_type' => 'physical_print',
            'shipping_address' => [
                'recipient' => 'Alex Maker',
                'line1' => '100 Studio Rd',
                'city' => 'Austin',
                'country' => 'US',
                'postal_code' => '78701',
            ],
            'items' => [[
                'model_3d_id' => $model->id,
                'filament_id' => $filament->id,
                'quantity' => 2,
                'scale_percent' => 100,
                'infill_percent' => 20,
                'layer_height_mm' => 0.20,
            ]],
        ]);

        $orderRes->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.items.0.model_snapshot.title', 'Original Gear v1');

        $orderId = (int) $orderRes->json('data.id');
        $deductedGrams = (int) $orderRes->json('data.items.0.estimated_weight_grams');
        $this->assertGreaterThan(0, $deductedGrams);
        $this->assertSame(1000 - $deductedGrams, $filament->fresh()->stock_grams);

        // Mutate the catalog model later — order snapshot must stay immutable
        $model->update(['title' => 'Renamed Gear v2', 'base_price_cents' => 9900]);

        $this->withToken($token)
            ->getJson("/api/v1/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.items.0.model_snapshot.title', 'Original Gear v1')
            ->assertJsonPath('data.items.0.model_snapshot.base_price_cents', 3000);
    }

    public function test_order_rejects_insufficient_filament_stock(): void
    {
        $customer = User::factory()->create();
        $token = app(AuthService::class)->issueToken($customer)['token'];

        $model = Model3D::factory()->create(['estimated_weight_grams' => 300]);
        $filament = Filament::factory()->create(['stock_grams' => 50]);

        $this->withToken($token)->postJson('/api/v1/orders', [
            'fulfillment_type' => 'physical_print',
            'shipping_address' => [
                'recipient' => 'Alex Maker',
                'line1' => '100 Studio Rd',
                'city' => 'Austin',
                'country' => 'US',
                'postal_code' => '78701',
            ],
            'items' => [[
                'model_3d_id' => $model->id,
                'filament_id' => $filament->id,
                'quantity' => 1,
            ]],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('meta.code', 'INSUFFICIENT_STOCK');
    }

    public function test_staff_can_advance_funnel_stages_and_invalid_jumps_are_rejected(): void
    {
        $customer = User::factory()->create();
        $staff = User::factory()->staff()->create();
        $customerToken = app(AuthService::class)->issueToken($customer)['token'];
        $staffToken = app(AuthService::class)->issueToken($staff)['token'];

        $model = Model3D::factory()->create(['estimated_weight_grams' => 80]);
        $filament = Filament::factory()->create(['stock_grams' => 2000]);

        $orderId = (int) $this->withToken($customerToken)->postJson('/api/v1/orders', [
            'fulfillment_type' => 'physical_print',
            'shipping_address' => [
                'recipient' => 'Alex Maker',
                'line1' => '100 Studio Rd',
                'city' => 'Austin',
                'country' => 'US',
                'postal_code' => '78701',
            ],
            'items' => [[
                'model_3d_id' => $model->id,
                'filament_id' => $filament->id,
                'quantity' => 1,
            ]],
        ])->assertCreated()->json('data.id');

        // Cannot jump directly from pending -> shipped
        $this->withToken($staffToken)
            ->patchJson("/api/v1/orders/{$orderId}/status", ['status' => 'shipped'])
            ->assertUnprocessable()
            ->assertJsonPath('meta.code', 'INVALID_STATUS_TRANSITION');

        // Valid progression pending -> slicing -> printing
        $this->withToken($staffToken)
            ->patchJson("/api/v1/orders/{$orderId}/status", [
                'status' => 'slicing',
                'note' => 'Prepared 0.16mm profile',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'slicing')
            ->assertJsonCount(2, 'data.status_history');
    }
}
