<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quotes', function (Blueprint $table): void {
            $table->id();
            $table->string('quote_number', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('filament_id')->constrained('filaments')->restrictOnDelete();
            $table->string('customer_name', 120);
            $table->string('customer_email', 160)->index();
            $table->string('project_title', 180);
            $table->string('asset_format', 12)->default('stl');
            $table->string('asset_path', 255)->nullable();
            $table->string('asset_original_name', 180)->nullable();
            $table->decimal('volume_cm3', 9, 2);
            $table->unsignedInteger('estimated_weight_grams');
            $table->unsignedInteger('infill_percent')->default(20);
            $table->decimal('layer_height_mm', 4, 2)->default(0.20);
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedInteger('estimated_price_cents');
            $table->unsignedInteger('estimated_print_minutes');
            $table->string('status', 24)->default('submitted')->index();
            $table->text('notes')->nullable();
            $table->text('admin_notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quotes');
    }
};
