<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\FilamentMaterial;
use App\Models\User;
use App\Modules\Auth\Services\AuthService;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Files\Services\AssetSecurityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class QuotesApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_submit_custom_quote_with_stl_and_admin_can_approve_it(): void
    {
        Storage::fake('local');

        $filament = Filament::factory()->create([
            'material' => FilamentMaterial::PETG,
            'price_per_gram_cents' => 8,
        ]);

        $stlFile = UploadedFile::fake()->createWithContent(
            'custom-bracket.stl',
            AssetSecurityService::buildValidBinaryStl('Custom Bracket', 10),
        );

        $submit = $this->post('/api/v1/quotes', [
            'customer_name' => 'Maya Lin',
            'customer_email' => 'maya@robotics.dev',
            'project_title' => 'Sensor Bracket Rev3',
            'filament_id' => $filament->id,
            'volume_cm3' => 42.5,
            'infill_percent' => 30,
            'layer_height_mm' => 0.16,
            'quantity' => 5,
            'asset' => $stlFile,
        ], ['Accept' => 'application/json']);

        $submit->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'submitted')
            ->assertJsonPath('data.has_uploaded_file', true);

        $quoteId = (int) $submit->json('data.id');
        $this->assertGreaterThan(0, (int) $submit->json('data.estimated_price_cents'));

        $admin = User::factory()->admin()->create();
        $adminToken = app(AuthService::class)->issueToken($admin)['token'];

        $this->withToken($adminToken)
            ->patchJson("/api/v1/quotes/{$quoteId}/review", [
                'status' => 'approved',
                'admin_notes' => 'Mesh manifold verified; ready for print farm queue.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');
    }
}
