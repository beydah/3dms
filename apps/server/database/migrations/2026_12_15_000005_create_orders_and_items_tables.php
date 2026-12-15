<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('order_number', 32)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('status', 32)->default('pending')->index();
            $table->string('fulfillment_type', 24)->default('physical_print');
            $table->unsignedInteger('subtotal_cents');
            $table->unsignedInteger('shipping_cents')->default(0);
            $table->unsignedInteger('total_cents');
            $table->string('currency', 8)->default('USD');
            $table->json('shipping_address')->nullable();
            $table->text('notes')->nullable();
            $table->json('status_history');
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('model_3d_id')->nullable()->constrained('models_3d')->nullOnDelete();
            $table->foreignId('filament_id')->nullable()->constrained('filaments')->nullOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedInteger('scale_percent')->default(100);
            $table->unsignedInteger('infill_percent')->default(20);
            $table->decimal('layer_height_mm', 4, 2)->default(0.20);
            $table->unsignedInteger('estimated_weight_grams')->default(0);
            $table->unsignedInteger('unit_price_cents');
            $table->unsignedInteger('line_total_cents');
            $table->json('model_snapshot');
            $table->json('filament_snapshot')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
