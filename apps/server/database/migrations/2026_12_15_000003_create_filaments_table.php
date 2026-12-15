<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('filaments', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('material', 24)->index();
            $table->string('brand', 80);
            $table->string('color_name', 60);
            $table->string('color_hex', 7);
            $table->decimal('diameter_mm', 4, 2)->default(1.75);
            $table->unsignedInteger('price_per_gram_cents');
            $table->unsignedInteger('stock_grams')->default(0);
            $table->unsignedInteger('low_stock_threshold_grams')->default(500);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('filaments');
    }
};
