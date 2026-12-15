<?php

declare(strict_types=1);

namespace App\Modules\Auth\Middleware;

use App\Enums\ApiErrorCode;
use App\Enums\UserRole;
use App\Models\User;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return ApiResponse::error(
                'Authentication required.',
                ApiErrorCode::Unauthorized,
                401,
            );
        }

        $allowedRoles = array_map(
            static fn (string $role): UserRole => UserRole::from($role),
            $roles,
        );

        if (! $user->hasRole(...$allowedRoles)) {
            return ApiResponse::error(
                'You do not have permission to access this resource.',
                ApiErrorCode::Forbidden,
                403,
            );
        }

        return $next($request);
    }
}
