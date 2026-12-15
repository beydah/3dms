<?php

declare(strict_types=1);

namespace App\Modules\Auth\Middleware;

use App\Enums\ApiErrorCode;
use App\Modules\Auth\Models\ApiToken;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next, string $mode = 'required'): Response
    {
        $plainToken = $request->bearerToken();

        if (! is_string($plainToken) || $plainToken === '') {
            if ($mode === 'optional') {
                return $next($request);
            }

            return ApiResponse::error(
                'Authentication token is required.',
                ApiErrorCode::Unauthorized,
                401,
            );
        }

        $tokenHash = hash('sha256', $plainToken);

        $tokenRecord = ApiToken::query()
            ->with('user')
            ->where('token_hash', $tokenHash)
            ->first();

        if (! $tokenRecord || $tokenRecord->isExpired() || ! $tokenRecord->user) {
            return ApiResponse::error(
                'Invalid or expired authentication token.',
                ApiErrorCode::Unauthorized,
                401,
            );
        }

        $tokenRecord->forceFill(['last_used_at' => now()])->save();

        Auth::setUser($tokenRecord->user);
        $request->setUserResolver(static fn () => $tokenRecord->user);
        $request->attributes->set('current_api_token', $tokenRecord);

        return $next($request);
    }
}
