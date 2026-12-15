<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Auth\Services\AuthService;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Files\Services\AssetSecurityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use ZipArchive;

class SignedAssetVaultTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_upload_accepts_valid_stl_glb_3mf_and_rejects_disguised_html(): void
    {
        Storage::fake('local');

        $admin = User::factory()->admin()->create();
        $token = app(AuthService::class)->issueToken($admin)['token'];
        $model = Model3D::factory()->create();

        // 1. Disguised HTML document renamed to .stl MUST be rejected by magic-byte guard
        $spoofed = UploadedFile::fake()->createWithContent(
            'disguised.stl',
            '<html><body>not a valid 3d geometry</body></html>',
        );

        $this->withToken($token)
            ->post("/api/v1/models/{$model->id}/asset", ['asset' => $spoofed], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath('meta.code', 'INVALID_ASSET_SIGNATURE');

        // 2. Corrupted binary STL with mismatched triangle length MUST be rejected
        $corrupted = UploadedFile::fake()->createWithContent(
            'corrupted.stl',
            str_repeat("\x00", 80).pack('V', 9999).'short',
        );

        $this->withToken($token)
            ->post("/api/v1/models/{$model->id}/asset", ['asset' => $corrupted], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath('meta.code', 'INVALID_ASSET_SIGNATURE');

        // 3. Valid binary STL MUST pass and be saved outside public storage with UUID name
        $validStl = UploadedFile::fake()->createWithContent(
            'planetary-gear.stl',
            AssetSecurityService::buildValidBinaryStl('Valid Planetary Gear', 16),
        );

        $this->withToken($token)
            ->post("/api/v1/models/{$model->id}/asset", ['asset' => $validStl], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.asset_format', 'stl')
            ->assertJsonPath('data.has_downloadable_asset', true);

        $model->refresh();
        $this->assertNotNull($model->asset_path);
        $this->assertStringStartsWith('models/', $model->asset_path);
        Storage::disk('local')->assertExists($model->asset_path);

        // 4. Valid minimal GLB v2 payload MUST pass
        $glbJson = '{"asset":{"version":"2.0"}}';
        $paddedJson = str_pad($glbJson, (int) (ceil(strlen($glbJson) / 4) * 4), ' ');
        $totalLen = 12 + 8 + strlen($paddedJson);
        $glbBytes = pack('a4VV', 'glTF', 2, $totalLen).pack('Va4', strlen($paddedJson), 'JSON').$paddedJson;

        $validGlb = UploadedFile::fake()->createWithContent('studio-lamp.glb', $glbBytes);
        $this->withToken($token)
            ->post("/api/v1/models/{$model->id}/asset", ['asset' => $validGlb], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.asset_format', 'glb');

        // 5. Valid 3MF OPC archive with 3D/3dmodel.model MUST pass
        $tmpZip = tempnam(sys_get_temp_dir(), '3dms_test_3mf_');
        $zip = new ZipArchive;
        $zip->open($tmpZip, ZipArchive::OVERWRITE);
        $zip->addFromString('3D/3dmodel.model', '<model unit="millimeter"></model>');
        $zip->close();
        $threeMfBytes = (string) file_get_contents($tmpZip);
        @unlink($tmpZip);

        $valid3mf = UploadedFile::fake()->createWithContent('wrist-assembly.3mf', $threeMfBytes);
        $this->withToken($token)
            ->post("/api/v1/models/{$model->id}/asset", ['asset' => $valid3mf], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.asset_format', '3mf');
    }

    public function test_signed_download_requires_ownership_and_rejects_tampered_signatures(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $stranger = User::factory()->create();
        $buyerToken = app(AuthService::class)->issueToken($buyer)['token'];
        $strangerToken = app(AuthService::class)->issueToken($stranger)['token'];

        $stored = app(AssetSecurityService::class)->storeGeneratedBinaryStl('Licensed Model', 8);
        $model = Model3D::factory()->create([
            'asset_path' => $stored['path'],
            'asset_original_name' => 'licensed-model.stl',
            'asset_sha256' => $stored['sha256'],
            'asset_size_bytes' => $stored['size_bytes'],
            'digital_price_cents' => 1500,
        ]);

        // Unpurchased user gets 403
        $this->withToken($strangerToken)
            ->postJson("/api/v1/models/{$model->id}/download-url")
            ->assertForbidden()
            ->assertJsonPath('meta.code', 'FORBIDDEN');

        // Buyer purchases digital download
        $this->withToken($buyerToken)->postJson('/api/v1/orders', [
            'fulfillment_type' => 'digital_download',
            'items' => [[
                'model_3d_id' => $model->id,
                'quantity' => 1,
            ]],
        ])->assertCreated();

        // Buyer receives temporary signed URL
        $signedRes = $this->withToken($buyerToken)
            ->postJson("/api/v1/models/{$model->id}/download-url")
            ->assertOk()
            ->assertJsonStructure(['data' => ['download_url', 'expires_at', 'filename', 'sha256']]);

        $signedUrl = (string) $signedRes->json('data.download_url');

        // Valid signed URL streams asset bytes
        $streamRes = $this->get($signedUrl);
        $streamRes->assertOk();
        $this->assertStringContainsString('attachment', (string) $streamRes->headers->get('content-disposition'));

        // Tampered signature MUST fail with 403
        $this->get($signedUrl.'tampered')
            ->assertForbidden();
    }
}
