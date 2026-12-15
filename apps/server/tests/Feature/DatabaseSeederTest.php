<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Orders\Models\Order;
use App\Modules\Quotes\Models\Quote;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_populates_complete_demo_studio_idempotently(): void
    {
        Storage::fake('local');

        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(3, User::query()->count());
        $this->assertSame(6, Filament::query()->count());
        $this->assertSame(6, Model3D::query()->count());
        $this->assertSame(3, Order::query()->count());
        $this->assertSame(2, Quote::query()->count());

        $firstModel = Model3D::query()->firstOrFail();
        $this->assertNotNull($firstModel->asset_path);
        Storage::disk('local')->assertExists($firstModel->asset_path);
    }
}
