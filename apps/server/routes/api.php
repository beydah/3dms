<?php

declare(strict_types=1);

use App\Modules\Auth\Controllers\AuthController;
use App\Modules\Catalog\Controllers\CatalogController;
use App\Modules\Filaments\Controllers\FilamentController;
use App\Modules\Files\Controllers\SignedDownloadController;
use App\Modules\Health\Controllers\HealthController;
use App\Modules\Orders\Controllers\OrderController;
use App\Modules\Quotes\Controllers\QuoteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware('throttle:api')->group(function (): void {
    // Public Health & Storefront Discovery
    Route::get('/health', HealthController::class)->name('api.v1.health');
    Route::get('/models', [CatalogController::class, 'index'])->middleware('auth.api:optional');
    Route::get('/models/{slugOrId}', [CatalogController::class, 'show'])->middleware('auth.api:optional');
    Route::get('/filaments', [FilamentController::class, 'index']);

    // Custom 3D Print Quotes (public or authenticated)
    Route::post('/quotes', [QuoteController::class, 'store'])
        ->middleware(['auth.api:optional', 'throttle:uploads']);

    // Authentication (rate-limited)
    Route::prefix('auth')->middleware('throttle:auth')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    // Temporary Signed Asset Stream (protected by HMAC signature + TTL)
    Route::get('/downloads/{model}/stream', [SignedDownloadController::class, 'stream'])
        ->middleware(['signed', 'throttle:downloads'])
        ->name('api.v1.downloads.stream');

    // Authenticated Customer & Studio Routes
    Route::middleware('auth.api')->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Customer Orders & Quotes
        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{order}', [OrderController::class, 'show']);
        Route::get('/quotes', [QuoteController::class, 'index']);

        // Signed Download URL Generator (ownership or staff/admin verified)
        Route::post('/models/{model}/download-url', [SignedDownloadController::class, 'issueUrl'])
            ->middleware('throttle:downloads');

        // Operations & Admin Controls (staff + admin)
        Route::middleware('role:admin,staff')->group(function (): void {
            Route::get('/admin/metrics', [OrderController::class, 'metrics']);
            Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus']);
            Route::patch('/filaments/{filament}/stock', [FilamentController::class, 'adjustStock']);
            Route::patch('/quotes/{quote}/review', [QuoteController::class, 'review']);
        });

        // Strict Admin-Only Catalog & Filament Management
        Route::middleware('role:admin')->group(function (): void {
            Route::post('/models', [CatalogController::class, 'store']);
            Route::patch('/models/{model}', [CatalogController::class, 'update']);
            Route::delete('/models/{model}', [CatalogController::class, 'destroy']);
            Route::post('/models/{model}/asset', [CatalogController::class, 'uploadAsset'])
                ->middleware('throttle:uploads');
            Route::post('/filaments', [FilamentController::class, 'store']);
        });
    });
});
