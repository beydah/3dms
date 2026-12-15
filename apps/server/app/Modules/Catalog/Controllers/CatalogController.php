<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Controllers;

use App\Enums\ApiErrorCode;
use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Catalog\Requests\StoreModel3DRequest;
use App\Modules\Catalog\Requests\UpdateModel3DRequest;
use App\Modules\Catalog\Requests\UploadAssetRequest;
use App\Modules\Catalog\Resources\Model3DResource;
use App\Modules\Catalog\Services\CatalogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Model3D::query()
            ->orderByDesc('is_featured')
            ->orderByDesc('created_at');

        $isManager = $request->user()?->canManageOperations() ?? false;
        if (! $isManager || ! $request->boolean('include_unpublished', false)) {
            $query->where('is_published', true);
        }

        if ($request->filled('category') && $request->string('category')->toString() !== 'all') {
            $query->where('category', $request->string('category')->toString());
        }

        if ($request->filled('format')) {
            $query->where('asset_format', strtolower($request->string('format')->toString()));
        }

        if ($request->boolean('featured', false)) {
            $query->where('is_featured', true);
        }

        if ($request->filled('search')) {
            $term = '%'.trim($request->string('search')->toString()).'%';
            $query->where(static function ($q) use ($term): void {
                $q->where('title', 'like', $term)
                    ->orWhere('summary', 'like', $term)
                    ->orWhere('category', 'like', $term);
            });
        }

        $perPage = min(50, max(1, (int) $request->integer('per_page', 12)));
        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            Model3DResource::collection($paginator->items())->resolve(),
            '3D model catalog retrieved.',
            [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function show(Request $request, string $slugOrId): JsonResponse
    {
        $query = Model3D::query();

        $model = ctype_digit($slugOrId)
            ? $query->where('id', (int) $slugOrId)->first()
            : $query->where('slug', $slugOrId)->first();

        if (! $model || (! $model->is_published && ! ($request->user()?->canManageOperations() ?? false))) {
            return ApiResponse::error(
                '3D model not found.',
                ApiErrorCode::NotFound,
                404,
            );
        }

        return ApiResponse::success(
            (new Model3DResource($model))->resolve(),
            '3D model loaded.',
        );
    }

    public function store(StoreModel3DRequest $request): JsonResponse
    {
        $model = $this->catalogService->create($request->validated());

        return ApiResponse::created(
            (new Model3DResource($model))->resolve(),
            '3D model created successfully.',
        );
    }

    public function update(UpdateModel3DRequest $request, Model3D $model): JsonResponse
    {
        $updated = $this->catalogService->update($model, $request->validated());

        return ApiResponse::success(
            (new Model3DResource($updated))->resolve(),
            '3D model updated successfully.',
        );
    }

    public function uploadAsset(UploadAssetRequest $request, Model3D $model): JsonResponse
    {
        $updated = $this->catalogService->attachAsset($model, $request->file('asset'));

        return ApiResponse::success(
            (new Model3DResource($updated))->resolve(),
            '3D source asset verified and stored securely.',
        );
    }

    public function destroy(Model3D $model): JsonResponse
    {
        $this->catalogService->delete($model);

        return ApiResponse::success(null, '3D model deleted.');
    }
}
