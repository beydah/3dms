<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('models_3d', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 160)->unique();
            $table->string('title', 180);
            $table->string('summary', 280);
            $table->text('description');
            $table->string('category', 60)->index();
            $table->string('asset_format', 12)->default('stl')->index();
            $table->string('asset_path', 255)->nullable();
            $table->string('asset_original_name', 180)->nullable();
            $table->string('asset_sha256', 64)->nullable();
            $table->unsignedBigInteger('asset_size_bytes')->default(0);
            $table->string('preview_preset', 48)->default('precision-gear');
            $table->unsignedInteger('base_price_cents');
            $table->unsignedInteger('digital_price_cents');
            $table->unsignedInteger('estimated_weight_grams');
            $table->unsignedInteger('estimated_print_minutes');
            $table->decimal('dimensions_x_mm', 7, 2);
            $table->decimal('dimensions_y_mm', 7, 2);
            $table->decimal('dimensions_z_mm', 7, 2);
            $table->unsignedInteger('triangle_count')->default(0);
            $table->boolean('is_featured')->default(false)->index();
            $table->boolean('is_published')->default(true)->index();
            $table->unsignedInteger('downloads_count')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('models_3d');
    }
};
