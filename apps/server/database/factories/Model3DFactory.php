<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\AssetFormat;
use App\Modules\Catalog\Models\Model3D;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Model3D>
 */
class Model3DFactory extends Factory
{
    protected $model = Model3D::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->unique()->words(3, true);

        return [
            'slug' => Str::slug($title),
            'title' => ucwords($title),
            'summary' => fake()->sentence(12),
            'description' => fake()->paragraphs(2, true),
            'category' => fake()->randomElement(['Mechanical', 'Architecture', 'Robotics', 'Home & Desk', 'Lighting']),
            'asset_format' => AssetFormat::STL,
            'asset_path' => null,
            'asset_original_name' => null,
            'asset_sha256' => null,
            'asset_size_bytes' => 0,
            'preview_preset' => 'precision-gear',
            'base_price_cents' => fake()->numberBetween(1800, 9500),
            'digital_price_cents' => fake()->numberBetween(600, 2900),
            'estimated_weight_grams' => fake()->numberBetween(35, 280),
            'estimated_print_minutes' => fake()->numberBetween(60, 480),
            'dimensions_x_mm' => fake()->randomFloat(1, 40, 220),
            'dimensions_y_mm' => fake()->randomFloat(1, 40, 220),
            'dimensions_z_mm' => fake()->randomFloat(1, 20, 180),
            'triangle_count' => fake()->numberBetween(4800, 140000),
            'is_featured' => false,
            'is_published' => true,
            'downloads_count' => 0,
        ];
    }
}
