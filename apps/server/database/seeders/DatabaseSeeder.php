<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\AssetFormat;
use App\Enums\FilamentMaterial;
use App\Enums\OrderStatus;
use App\Enums\QuoteStatus;
use App\Enums\UserRole;
use App\Models\User;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Files\Services\AssetSecurityService;
use App\Modules\Orders\Models\Order;
use App\Modules\Quotes\Models\Quote;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $assetSecurity = app(AssetSecurityService::class);

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@3dms.dev'],
            [
                'name' => 'Studio Admin',
                'password' => 'Admin3dms!2026',
                'role' => UserRole::Admin,
                'email_verified_at' => now(),
            ],
        );

        $staff = User::query()->firstOrCreate(
            ['email' => 'operator@3dms.dev'],
            [
                'name' => 'Print Farm Operator',
                'password' => 'Operator3dms!2026',
                'role' => UserRole::Staff,
                'email_verified_at' => now(),
            ],
        );

        $customer = User::query()->firstOrCreate(
            ['email' => 'customer@3dms.dev'],
            [
                'name' => 'Alex Rivera',
                'password' => 'Customer3dms!2026',
                'role' => UserRole::Customer,
                'email_verified_at' => now(),
            ],
        );

        $filamentSeed = [
            [
                'name' => 'Obsidian Matte PLA',
                'material' => FilamentMaterial::PLA,
                'brand' => 'Polymaker',
                'color_name' => 'Obsidian Black',
                'color_hex' => '#18181b',
                'price_per_gram_cents' => 6,
                'stock_grams' => 4800,
                'low_stock_threshold_grams' => 800,
            ],
            [
                'name' => 'Electric Cyan PETG',
                'material' => FilamentMaterial::PETG,
                'brand' => 'Prusament',
                'color_name' => 'Cyan Pulse',
                'color_hex' => '#06b6d4',
                'price_per_gram_cents' => 8,
                'stock_grams' => 3100,
                'low_stock_threshold_grams' => 600,
            ],
            [
                'name' => 'Carbon Fiber ABS-CF',
                'material' => FilamentMaterial::ABS,
                'brand' => 'Bambu Lab',
                'color_name' => 'Graphite CF',
                'color_hex' => '#3f3f46',
                'price_per_gram_cents' => 14,
                'stock_grams' => 420,
                'low_stock_threshold_grams' => 600,
            ],
            [
                'name' => 'Titanium Silver PLA+',
                'material' => FilamentMaterial::PLA,
                'brand' => 'eSUN',
                'color_name' => 'Brushed Titanium',
                'color_hex' => '#a1a1aa',
                'price_per_gram_cents' => 7,
                'stock_grams' => 2600,
                'low_stock_threshold_grams' => 500,
            ],
            [
                'name' => 'Amber Industrial TPU 95A',
                'material' => FilamentMaterial::TPU,
                'brand' => 'Polymaker',
                'color_name' => 'Signal Amber',
                'color_hex' => '#f59e0b',
                'price_per_gram_cents' => 11,
                'stock_grams' => 1450,
                'low_stock_threshold_grams' => 500,
            ],
            [
                'name' => 'Emerald Engineering Resin',
                'material' => FilamentMaterial::RESIN,
                'brand' => 'Siraya Tech',
                'color_name' => 'Emerald Translucent',
                'color_hex' => '#10b981',
                'price_per_gram_cents' => 18,
                'stock_grams' => 350,
                'low_stock_threshold_grams' => 500,
            ],
        ];

        $filaments = collect($filamentSeed)->map(
            static fn (array $item): Filament => Filament::query()->firstOrCreate(
                ['name' => $item['name']],
                $item,
            ),
        );

        $modelSeed = [
            [
                'slug' => 'planetary-gearbox-mk4',
                'title' => 'Planetary Gearbox MK4',
                'summary' => 'Print-in-place 5:1 planetary reducer engineered with 0.2mm helical tolerances for NEMA-17 robotics.',
                'description' => 'Precision print-in-place planetary gearbox designed for high-torque robotics actuators and educational demonstrations. Engineered with self-supporting 35-degree helical teeth requiring zero supports on calibrated FDM machines.',
                'category' => 'Mechanical',
                'asset_format' => AssetFormat::STL,
                'preview_preset' => 'precision-gear',
                'base_price_cents' => 3400,
                'digital_price_cents' => 1200,
                'estimated_weight_grams' => 118,
                'estimated_print_minutes' => 245,
                'dimensions_x_mm' => 92.0,
                'dimensions_y_mm' => 92.0,
                'dimensions_z_mm' => 38.5,
                'triangle_count' => 42800,
                'is_featured' => true,
            ],
            [
                'slug' => 'voronoi-obsidian-lamp',
                'title' => 'Voronoi Obsidian Desk Lamp',
                'summary' => 'Parametric cellular lattice diffuser sculpted for warm E27 LED cores and dramatic shadow projection.',
                'description' => 'Algorithmically generated Voronoi light shade optimized for zero-retraction spiral extrusion and clean overhangs. Includes integrated bayonet twist-lock base compatible with standard EU/US E27 sockets.',
                'category' => 'Lighting',
                'asset_format' => AssetFormat::GLB,
                'preview_preset' => 'voronoi-lantern',
                'base_price_cents' => 5900,
                'digital_price_cents' => 1600,
                'estimated_weight_grams' => 210,
                'estimated_print_minutes' => 430,
                'dimensions_x_mm' => 145.0,
                'dimensions_y_mm' => 145.0,
                'dimensions_z_mm' => 220.0,
                'triangle_count' => 98400,
                'is_featured' => true,
            ],
            [
                'slug' => 'six-dof-robot-wrist',
                'title' => '6-DOF Robotic Wrist Joint',
                'summary' => 'Carbon-reinforced differential gimbal wrist housing with integrated cable pass-through channels.',
                'description' => 'Lightweight robotic end-effector wrist assembly built for desktop 6-DOF manipulator arms. Designed for M3 heat-set inserts, 608ZZ bearings, and carbon-fiber PETG or ABS-CF rigidity.',
                'category' => 'Robotics',
                'asset_format' => AssetFormat::THREEMF,
                'preview_preset' => 'robot-actuator',
                'base_price_cents' => 7200,
                'digital_price_cents' => 2400,
                'estimated_weight_grams' => 165,
                'estimated_print_minutes' => 320,
                'dimensions_x_mm' => 110.0,
                'dimensions_y_mm' => 86.0,
                'dimensions_z_mm' => 124.0,
                'triangle_count' => 64200,
                'is_featured' => true,
            ],
            [
                'slug' => 'parametric-studio-stand',
                'title' => 'Parametric Studio Headphone Stand',
                'summary' => 'Cantilevered acoustic desk sculpture with weighted base cavity and concealed USB-C routing.',
                'description' => 'Minimalist architectural desk stand engineered around a swept spine rib that distributes headband pressure evenly without creasing ear cushions. Features a snap-fit bottom hatch for steel ballast.',
                'category' => 'Home & Desk',
                'asset_format' => AssetFormat::STL,
                'preview_preset' => 'desk-monolith',
                'base_price_cents' => 4400,
                'digital_price_cents' => 1100,
                'estimated_weight_grams' => 190,
                'estimated_print_minutes' => 360,
                'dimensions_x_mm' => 120.0,
                'dimensions_y_mm' => 135.0,
                'dimensions_z_mm' => 248.0,
                'triangle_count' => 31500,
                'is_featured' => false,
            ],
            [
                'slug' => 'axial-jet-impeller',
                'title' => 'Axial Turbine Impeller Core',
                'summary' => 'Aerodynamically swept 11-blade axial fan rotor balanced for desktop wind tunnels and ducted testing.',
                'description' => 'High-efficiency swept airfoil rotor modeled with constant-chord root fillets for superior interlayer shear strength. Ideal for SLA engineering resin or annealed PETG flow benches.',
                'category' => 'Mechanical',
                'asset_format' => AssetFormat::STL,
                'preview_preset' => 'turbine-core',
                'base_price_cents' => 4800,
                'digital_price_cents' => 1500,
                'estimated_weight_grams' => 94,
                'estimated_print_minutes' => 195,
                'dimensions_x_mm' => 118.0,
                'dimensions_y_mm' => 118.0,
                'dimensions_z_mm' => 46.0,
                'triangle_count' => 76900,
                'is_featured' => false,
            ],
            [
                'slug' => 'brutalist-pavilion-maquette',
                'title' => 'Brutalist Pavilion Architectural Scale',
                'summary' => '1:100 cantilevered concrete gallery maquette with stepped courtyard terraces and facade fins.',
                'description' => 'Museum-grade architectural scale study showcasing deep shadow louvers, suspended mezzanine slabs, and crisp 0.12mm detail edges for matte PLA or grey photopolymer prints.',
                'category' => 'Architecture',
                'asset_format' => AssetFormat::GLB,
                'preview_preset' => 'brutalist-pavilion',
                'base_price_cents' => 6400,
                'digital_price_cents' => 1900,
                'estimated_weight_grams' => 176,
                'estimated_print_minutes' => 410,
                'dimensions_x_mm' => 180.0,
                'dimensions_y_mm' => 140.0,
                'dimensions_z_mm' => 84.0,
                'triangle_count' => 53100,
                'is_featured' => false,
            ],
        ];

        $models = collect($modelSeed)->map(static function (array $item) use ($assetSecurity): Model3D {
            $existing = Model3D::query()->where('slug', $item['slug'])->first();
            if ($existing) {
                return $existing;
            }

            $stored = $assetSecurity->storeGeneratedBinaryStl('3DMS '.$item['title'], 24);

            return Model3D::query()->create([
                ...$item,
                'asset_path' => $stored['path'],
                'asset_original_name' => $item['slug'].'.stl',
                'asset_sha256' => $stored['sha256'],
                'asset_size_bytes' => $stored['size_bytes'],
            ]);
        });

        // Seed 3 representative orders across production funnel stages if empty
        if (Order::query()->count() === 0) {
            /** @var Model3D $gear */
            $gear = $models[0];
            /** @var Model3D $lamp */
            $lamp = $models[1];
            /** @var Model3D $wrist */
            $wrist = $models[2];

            /** @var Filament $obsidianPla */
            $obsidianPla = $filaments[0];
            /** @var Filament $cyanPetg */
            $cyanPetg = $filaments[1];
            /** @var Filament $carbonAbs */
            $carbonAbs = $filaments[2];

            $order1 = Order::query()->create([
                'order_number' => '3DMS-2026A104',
                'user_id' => $customer->id,
                'status' => OrderStatus::Printing,
                'fulfillment_type' => 'physical_print',
                'subtotal_cents' => 7680,
                'shipping_cents' => 990,
                'total_cents' => 8670,
                'currency' => 'USD',
                'shipping_address' => [
                    'recipient' => 'Alex Rivera',
                    'line1' => '742 Precision Way',
                    'city' => 'Austin',
                    'country' => 'US',
                    'postal_code' => '78701',
                ],
                'notes' => 'Verify planetary gear clearance before shipping.',
                'status_history' => [
                    [
                        'status' => OrderStatus::Pending->value,
                        'note' => 'Order received and filament stock reserved.',
                        'changed_by' => $customer->name,
                        'timestamp' => now()->subHours(18)->toIso8601String(),
                    ],
                    [
                        'status' => OrderStatus::Slicing->value,
                        'note' => 'Sliced at 0.16mm layer height, gyroid infill 25%.',
                        'changed_by' => $staff->name,
                        'timestamp' => now()->subHours(12)->toIso8601String(),
                    ],
                    [
                        'status' => OrderStatus::Printing->value,
                        'note' => 'Active on Bambu X1E #03 (68% complete).',
                        'changed_by' => $staff->name,
                        'timestamp' => now()->subHours(4)->toIso8601String(),
                    ],
                ],
            ]);

            $order1->items()->create([
                'model_3d_id' => $gear->id,
                'filament_id' => $cyanPetg->id,
                'quantity' => 2,
                'scale_percent' => 100,
                'infill_percent' => 25,
                'layer_height_mm' => 0.16,
                'estimated_weight_grams' => 236,
                'unit_price_cents' => 3840,
                'line_total_cents' => 7680,
                'model_snapshot' => $gear->toOrderSnapshot(),
                'filament_snapshot' => $cyanPetg->toOrderSnapshot(),
            ]);

            $order2 = Order::query()->create([
                'order_number' => '3DMS-2026B219',
                'user_id' => $customer->id,
                'status' => OrderStatus::Delivered,
                'fulfillment_type' => 'digital_download',
                'subtotal_cents' => 4000,
                'shipping_cents' => 0,
                'total_cents' => 4000,
                'currency' => 'USD',
                'shipping_address' => null,
                'notes' => 'Commercial STL/GLB license bundle.',
                'status_history' => [
                    [
                        'status' => OrderStatus::Delivered->value,
                        'note' => 'Digital license unlocked immediately.',
                        'changed_by' => $customer->name,
                        'timestamp' => now()->subDays(3)->toIso8601String(),
                    ],
                ],
            ]);

            $order2->items()->createMany([
                [
                    'model_3d_id' => $lamp->id,
                    'filament_id' => null,
                    'quantity' => 1,
                    'scale_percent' => 100,
                    'infill_percent' => 20,
                    'layer_height_mm' => 0.20,
                    'estimated_weight_grams' => 0,
                    'unit_price_cents' => 1600,
                    'line_total_cents' => 1600,
                    'model_snapshot' => $lamp->toOrderSnapshot(),
                    'filament_snapshot' => null,
                ],
                [
                    'model_3d_id' => $wrist->id,
                    'filament_id' => null,
                    'quantity' => 1,
                    'scale_percent' => 100,
                    'infill_percent' => 20,
                    'layer_height_mm' => 0.20,
                    'estimated_weight_grams' => 0,
                    'unit_price_cents' => 2400,
                    'line_total_cents' => 2400,
                    'model_snapshot' => $wrist->toOrderSnapshot(),
                    'filament_snapshot' => null,
                ],
            ]);

            $order3 = Order::query()->create([
                'order_number' => '3DMS-2026C305',
                'user_id' => $admin->id,
                'status' => OrderStatus::Slicing,
                'fulfillment_type' => 'physical_print',
                'subtotal_cents' => 7950,
                'shipping_cents' => 990,
                'total_cents' => 8940,
                'currency' => 'USD',
                'shipping_address' => [
                    'recipient' => 'Studio QA Bench',
                    'line1' => '100 Maker Lane',
                    'city' => 'Berlin',
                    'country' => 'DE',
                    'postal_code' => '10115',
                ],
                'notes' => 'Internal ABS-CF load test sample.',
                'status_history' => [
                    [
                        'status' => OrderStatus::Pending->value,
                        'note' => 'Internal studio job created.',
                        'changed_by' => $admin->name,
                        'timestamp' => now()->subHours(6)->toIso8601String(),
                    ],
                    [
                        'status' => OrderStatus::Slicing->value,
                        'note' => 'Preparing enclosed chamber ABS-CF profile.',
                        'changed_by' => $staff->name,
                        'timestamp' => now()->subHours(2)->toIso8601String(),
                    ],
                ],
            ]);

            $order3->items()->create([
                'model_3d_id' => $wrist->id,
                'filament_id' => $carbonAbs->id,
                'quantity' => 1,
                'scale_percent' => 100,
                'infill_percent' => 40,
                'layer_height_mm' => 0.16,
                'estimated_weight_grams' => 165,
                'unit_price_cents' => 7950,
                'line_total_cents' => 7950,
                'model_snapshot' => $wrist->toOrderSnapshot(),
                'filament_snapshot' => $carbonAbs->toOrderSnapshot(),
            ]);

            // Seed 2 custom quotes
            Quote::query()->create([
                'quote_number' => 'QTE-9041KLM2',
                'user_id' => $customer->id,
                'filament_id' => $obsidianPla->id,
                'customer_name' => $customer->name,
                'customer_email' => $customer->email,
                'project_title' => 'Custom LiDAR Gimbal Shroud v2',
                'asset_format' => AssetFormat::STL,
                'asset_original_name' => 'lidar-shroud-v2.stl',
                'volume_cm3' => 84.2,
                'estimated_weight_grams' => 112,
                'infill_percent' => 30,
                'layer_height_mm' => 0.16,
                'quantity' => 2,
                'estimated_price_cents' => 4820,
                'estimated_print_minutes' => 290,
                'status' => QuoteStatus::Submitted,
                'notes' => 'Need smooth outer perimeter for camera housing fit.',
            ]);

            Quote::query()->create([
                'quote_number' => 'QTE-8824ZXP9',
                'user_id' => $customer->id,
                'filament_id' => $carbonAbs->id,
                'customer_name' => 'Elena Vance',
                'customer_email' => 'elena@aerolab.io',
                'project_title' => 'Carbon Drone Battery Bay (Batch x6)',
                'asset_format' => AssetFormat::THREEMF,
                'asset_original_name' => 'battery-bay-rev4.3mf',
                'volume_cm3' => 52.0,
                'estimated_weight_grams' => 228,
                'infill_percent' => 45,
                'layer_height_mm' => 0.20,
                'quantity' => 6,
                'estimated_price_cents' => 14900,
                'estimated_print_minutes' => 520,
                'status' => QuoteStatus::Approved,
                'notes' => 'High heat resistance above 95C required.',
                'admin_notes' => 'Approved for enclosed chamber ABS-CF print run.',
            ]);
        }
    }
}
