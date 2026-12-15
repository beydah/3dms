<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\FilamentMaterial;
use App\Modules\Filaments\Models\Filament;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Filament>
 */
class FilamentFactory extends Factory
{
    protected $model = Filament::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->words(2, true).' Pro',
            'material' => fake()->randomElement(FilamentMaterial::cases()),
            'brand' => fake()->randomElement(['Polymaker', 'Prusament', 'Bambu Lab', 'eSUN']),
            'color_name' => fake()->safeColorName(),
            'color_hex' => fake()->hexColor(),
            'diameter_mm' => 1.75,
            'price_per_gram_cents' => fake()->numberBetween(4, 18),
            'stock_grams' => fake()->numberBetween(1200, 6000),
            'low_stock_threshold_grams' => 500,
            'is_active' => true,
        ];
    }
}
