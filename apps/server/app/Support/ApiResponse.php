<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\ApiErrorCode;
use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public static function success(
        mixed $data = null,
        string $message = 'OK',
        array $meta = [],
        int $status = 200,
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'data' => $data,
            'message' => $message,
            'meta' => $meta === [] ? (object) [] : $meta,
        ], $status);
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    public static function created(
        mixed $data = null,
        string $message = 'Resource created successfully.',
        array $meta = [],
    ): JsonResponse {
        return self::success($data, $message, $meta, 201);
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    public static function error(
        string $message,
        ApiErrorCode $code,
        int $status = 400,
        array $meta = [],
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'data' => null,
            'message' => $message,
            'meta' => array_merge(['code' => $code->value], $meta),
        ], $status);
    }
}
