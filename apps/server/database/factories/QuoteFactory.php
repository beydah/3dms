<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\AssetFormat;
use App\Enums\QuoteStatus;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Quotes\Models\Quote;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Quote>
 */
class QuoteFactory extends Factory
{
    protected $model = Quote::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'quote_number' => 'QTE-'.strtoupper(Str::random(8)),
            'user_id' => null,
            'filament_id' => Filament::factory(),
            'customer_name' => fake()->name(),
            'customer_email' => fake()->safeEmail(),
            'project_title' => 'Custom Enclosure Prototype',
            'asset_format' => AssetFormat::STL,
            'asset_path' => null,
            'asset_original_name' => 'enclosure.stl',
            'volume_cm3' => 64.5,
            'estimated_weight_grams' => 52,
            'infill_percent' => 25,
            'layer_height_mm' => 0.20,
            'quantity' => 2,
            'estimated_price_cents' => 3800,
            'estimated_print_minutes' => 165,
            'status' => QuoteStatus::Submitted,
            'notes' => 'Matte finish preferred.',
            'admin_notes' => null,
        ];
    }
}
