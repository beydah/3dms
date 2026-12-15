<?php

declare(strict_types=1);

namespace App\Modules\Files\Controllers;

use App\Enums\ApiErrorCode;
use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Catalog\Models\Model3D;
use App\Modules\Orders\Models\Order;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SignedDownloadController extends Controller
{
    public function issueUrl(Request $request, Model3D $model): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $model->asset_path || ! Storage::disk('local')->exists($model->asset_path)) {
            return ApiResponse::error(
                'No downloadable 3D source asset is attached to this model.',
                ApiErrorCode::NotFound,
                404,
            );
        }

        if (! $this->userCanDownloadModel($user, $model)) {
            return ApiResponse::error(
                'Purchase required to generate a signed download link for this 3D asset.',
                ApiErrorCode::Forbidden,
                403,
            );
        }

        $ttlMinutes = max(1, (int) env('SIGNED_DOWNLOAD_TTL_MINUTES', 15));
        $expiresAt = now()->addMinutes($ttlMinutes);

        $signedUrl = URL::temporarySignedRoute(
            'api.v1.downloads.stream',
            $expiresAt,
            [
                'model' => $model->id,
                'user' => $user->id,
            ],
        );

        return ApiResponse::success([
            'download_url' => $signedUrl,
            'expires_at' => $expiresAt->toIso8601String(),
            'filename' => $model->asset_original_name ?: ($model->slug.'.'.$model->asset_format->value),
            'sha256' => $model->asset_sha256,
            'size_bytes' => $model->asset_size_bytes,
        ], 'Temporary signed download link generated.');
    }

    public function stream(Request $request, Model3D $model): StreamedResponse|JsonResponse
    {
        if (! $model->asset_path || ! Storage::disk('local')->exists($model->asset_path)) {
            return ApiResponse::error(
                'The requested 3D asset file is unavailable.',
                ApiErrorCode::NotFound,
                404,
            );
        }

        $model->increment('downloads_count');

        $downloadName = $model->asset_original_name ?: ($model->slug.'.'.$model->asset_format->value);

        return Storage::disk('local')->download(
            $model->asset_path,
            $downloadName,
            [
                'Content-Type' => 'application/octet-stream',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store, max-age=0',
            ],
        );
    }

    private function userCanDownloadModel(User $user, Model3D $model): bool
    {
        if ($user->canManageOperations()) {
            return true;
        }

        return Order::query()
            ->where('user_id', $user->id)
            ->where('status', '!=', OrderStatus::Cancelled->value)
            ->whereHas('items', static function ($query) use ($model): void {
                $query->where('model_3d_id', $model->id);
            })
            ->exists();
    }
}
