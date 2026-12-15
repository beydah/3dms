<?php

declare(strict_types=1);

namespace App\Modules\Filaments\Controllers;

use App\Enums\ApiErrorCode;
use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Filaments\Requests\AdjustStockRequest;
use App\Modules\Filaments\Requests\StoreFilamentRequest;
use App\Modules\Filaments\Resources\FilamentResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FilamentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Filament::query()->orderBy('material')->orderBy('name');

        if (! $request->boolean('include_inactive', false)) {
            $query->where('is_active', true);
        }

        if ($request->filled('material')) {
            $query->where('material', strtoupper((string) $request->string('material')));
        }

        $filaments = $query->get();

        return ApiResponse::success(
            FilamentResource::collection($filaments)->resolve(),
            'Filaments retrieved successfully.',
            [
                'total' => $filaments->count(),
                'low_stock_count' => $filaments->filter->isLowStock()->count(),
            ],
        );
    }

    public function store(StoreFilamentRequest $request): JsonResponse
    {
        $filament = Filament::query()->create($request->validated());

        return ApiResponse::created(
            (new FilamentResource($filament))->resolve(),
            'Filament spool added to inventory.',
        );
    }

    public function adjustStock(AdjustStockRequest $request, Filament $filament): JsonResponse
    {
        $delta = (int) $request->validated('delta_grams');
        $nextStock = $filament->stock_grams + $delta;

        if ($nextStock < 0) {
            throw new DomainException(
                sprintf(
                    'Stock adjustment would drop %s below zero (available: %dg).',
                    $filament->name,
                    $filament->stock_grams,
                ),
                ApiErrorCode::InsufficientStock,
                422,
            );
        }

        $filament->update(['stock_grams' => $nextStock]);

        return ApiResponse::success(
            (new FilamentResource($filament->fresh()))->resolve(),
            'Filament stock adjusted.',
        );
    }
}
