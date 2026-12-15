<?php

declare(strict_types=1);

use App\Enums\ApiErrorCode;
use App\Exceptions\DomainException;
use App\Modules\Auth\Middleware\AuthenticateApiToken;
use App\Modules\Auth\Middleware\EnsureRole;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        apiPrefix: 'api',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'auth.api' => AuthenticateApiToken::class,
            'role' => EnsureRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $isApi = static fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->render(function (DomainException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                $exception->getMessage(),
                $exception->errorCode,
                $exception->statusCode,
                $exception->meta,
            );
        });

        $exceptions->render(function (ValidationException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                $exception->getMessage() ?: 'The given data was invalid.',
                ApiErrorCode::ValidationError,
                422,
                ['errors' => $exception->errors()],
            );
        });

        $exceptions->render(function (AuthenticationException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                $exception->getMessage() ?: 'Unauthenticated.',
                ApiErrorCode::Unauthorized,
                401,
            );
        });

        $exceptions->render(function (AuthorizationException|AccessDeniedHttpException|InvalidSignatureException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                $exception->getMessage() ?: 'Forbidden.',
                ApiErrorCode::Forbidden,
                403,
            );
        });

        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                'The requested resource was not found.',
                ApiErrorCode::NotFound,
                404,
            );
        });

        $exceptions->render(function (ThrottleRequestsException $exception, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            return ApiResponse::error(
                'Too many requests. Please slow down.',
                ApiErrorCode::RateLimited,
                429,
            );
        });
    })->create();
