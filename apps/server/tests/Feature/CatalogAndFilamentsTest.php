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

class CatalogAndFilamentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_catalog_supports_category_and_search_filtering(): void
    {
        Model3D::factory()->create([
            'title' => 'Helical Gear Reducer',
            'category' => 'Mechanical',
            'is_featured' => true,
            'is_published' => true,
        ]);
        Model3D::factory()->create([
            'title' => 'Brutalist Lamp',
            'category' => 'Lighting',
            'is_published' => true,
        ]);
        Model3D::factory()->create([
            'title' => 'Hidden Draft Mesh',
            'category' => 'Mechanical',
            'is_published' => false,
        ]);

        $response = $this->getJson('/api/v1/models?category=Mechanical&search=Helical');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Helical Gear Reducer');
    }

    public function test_admin_can_create_update_and_delete_3d_model(): void
    {
        $admin = User::factory()->admin()->create();
        $token = app(AuthService::class)->issueToken($admin)['token'];

        $created = $this->withToken($token)->postJson('/api/v1/models', [
            'title' => 'Carbon Gimbal Mount',
            'summary' => 'Precision dual-axis gimbal bracket ready for carbon PETG.',
            'description' => 'Engineered for optical stability and low-resonance drone payloads with M3 brass insert bosses.',
            'category' => 'Robotics',
            'asset_format' => 'stl',
            'base_price_cents' => 4200,
            'digital_price_cents' => 1400,
            'estimated_weight_grams' => 95,
            'estimated_print_minutes' => 180,
            'dimensions_x_mm' => 88.5,
            'dimensions_y_mm' => 72.0,
            'dimensions_z_mm' => 54.0,
            'triangle_count' => 38500,
            'is_featured' => true,
        ]);

        $created->assertCreated()
            ->assertJsonPath('data.slug', 'carbon-gimbal-mount');

        $modelId = (int) $created->json('data.id');

        $this->withToken($token)
            ->patchJson("/api/v1/models/{$modelId}", ['base_price_cents' => 4900])
            ->assertOk()
            ->assertJsonPath('data.base_price_cents', 4900);

        $this->withToken($token)
            ->deleteJson("/api/v1/models/{$modelId}")
            ->assertOk();

        $this->assertDatabaseMissing('models_3d', ['id' => $modelId]);
    }

    public function test_staff_can_adjust_filament_stock_and_trigger_low_stock_flag(): void
    {
        $staff = User::factory()->staff()->create();
        $token = app(AuthService::class)->issueToken($staff)['token'];

        $filament = Filament::factory()->create([
            'name' => 'Matte Slate PETG',
            'material' => FilamentMaterial::PETG,
            'stock_grams' => 900,
            'low_stock_threshold_grams' => 500,
        ]);

        $this->withToken($token)
            ->patchJson("/api/v1/filaments/{$filament->id}/stock", [
                'delta_grams' => -500,
                'reason' => 'Batch calibration run',
            ])
            ->assertOk()
            ->assertJsonPath('data.stock_grams', 400)
            ->assertJsonPath('data.is_low_stock', true);

        // Dropping below 0 must fail cleanly
        $this->withToken($token)
            ->patchJson("/api/v1/filaments/{$filament->id}/stock", [
                'delta_grams' => -600,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('meta.code', 'INSUFFICIENT_STOCK');
    }
}
