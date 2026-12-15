<?php

declare(strict_types=1);

namespace App\Modules\Auth\Services;

use App\Enums\ApiErrorCode;
use App\Enums\UserRole;
use App\Exceptions\DomainException;
use App\Models\User;
use App\Modules\Auth\Models\ApiToken;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    /**
     * @param  array{name: string, email: string, password: string, device_name?: string}  $payload
     * @return array{user: User, token: string, expires_at: string}
     */
    public function register(array $payload): array
    {
        $user = User::query()->create([
            'name' => trim($payload['name']),
            'email' => strtolower(trim($payload['email'])),
            'password' => $payload['password'],
            'role' => UserRole::Customer,
        ]);

        return $this->issueToken($user, $payload['device_name'] ?? 'web-client');
    }

    /**
     * @param  array{email: string, password: string, device_name?: string}  $payload
     * @return array{user: User, token: string, expires_at: string}
     */
    public function login(array $payload): array
    {
        $user = User::query()
            ->where('email', strtolower(trim($payload['email'])))
            ->first();

        if (! $user || ! Hash::check($payload['password'], $user->password)) {
            throw new DomainException(
                'Invalid email or password.',
                ApiErrorCode::Unauthorized,
                401,
            );
        }

        return $this->issueToken($user, $payload['device_name'] ?? 'web-client');
    }

    /**
     * @return array{user: User, token: string, expires_at: string}
     */
    public function issueToken(User $user, string $deviceName = 'api'): array
    {
        $plainTextToken = '3dms_'.bin2hex(random_bytes(32));
        $expiresAt = now()->addDays(14);

        ApiToken::query()->create([
            'user_id' => $user->id,
            'name' => mb_substr($deviceName, 0, 80),
            'token_hash' => hash('sha256', $plainTextToken),
            'expires_at' => $expiresAt,
        ]);

        return [
            'user' => $user,
            'token' => $plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }

    public function revokeToken(?ApiToken $token): void
    {
        $token?->delete();
    }
}
