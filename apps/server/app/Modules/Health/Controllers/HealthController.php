<?php

declare(strict_types=1);

namespace App\Modules\Health\Controllers;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $dbOk = true;
        $storageOk = true;

        try {
            DB::select('SELECT 1');
        } catch (Throwable) {
            $dbOk = false;
        }

        try {
            $storageOk = Storage::disk('local')->directoryExists('') || Storage::disk('local')->makeDirectory('models');
        } catch (Throwable) {
            $storageOk = false;
        }

        $healthy = $dbOk && $storageOk;

        return ApiResponse::success([
            'status' => $healthy ? 'healthy' : 'degraded',
            'service' => '3dms-api',
            'version' => '1.0.0',
            'checks' => [
                'database' => $dbOk ? 'ok' : 'error',
                'private_storage' => $storageOk ? 'ok' : 'error',
            ],
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 'All systems operational.' : 'Service degraded.', [], $healthy ? 200 : 503);
    }
}
