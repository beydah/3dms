<?php

declare(strict_types=1);

use App\Support\ApiResponse;
use Illuminate\Support\Facades\Route;

Route::get('/', static function () {
    return ApiResponse::success([
        'service' => '3DMS Studio API',
        'version' => '1.0.0',
        'docs' => 'https://github.com/beydah/3dms',
        'health' => '/api/v1/health',
    ], '3DMS Studio API is running.');
});
