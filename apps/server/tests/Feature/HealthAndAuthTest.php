<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthAndAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_unified_json_envelope(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'healthy')
            ->assertJsonPath('data.checks.database', 'ok');
    }

    public function test_customer_can_register_fetch_profile_and_logout(): void
    {
        $register = $this->postJson('/api/v1/auth/register', [
            'name' => 'Nova Maker',
            'email' => 'nova@3dms.dev',
            'password' => 'StrongPass!2026',
            'password_confirmation' => 'StrongPass!2026',
        ]);

        $register->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', 'customer')
            ->assertJsonStructure(['data' => ['token', 'token_type', 'expires_at', 'user']]);

        $token = (string) $register->json('data.token');

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.user.email', 'nova@3dms.dev');

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('success', true);

        // Revoked token must fail with 401
        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('meta.code', 'UNAUTHORIZED');
    }

    public function test_customer_is_forbidden_from_admin_routes_while_admin_is_allowed(): void
    {
        User::factory()->create([
            'email' => 'buyer@3dms.dev',
            'password' => 'BuyerPass!2026',
        ]);
        User::factory()->admin()->create([
            'email' => 'boss@3dms.dev',
            'password' => 'AdminPass!2026',
        ]);

        $customerToken = (string) $this->postJson('/api/v1/auth/login', [
            'email' => 'buyer@3dms.dev',
            'password' => 'BuyerPass!2026',
        ])->assertOk()->json('data.token');

        $this->withToken($customerToken)
            ->getJson('/api/v1/admin/metrics')
            ->assertForbidden()
            ->assertJsonPath('meta.code', 'FORBIDDEN');

        $adminToken = (string) $this->postJson('/api/v1/auth/login', [
            'email' => 'boss@3dms.dev',
            'password' => 'AdminPass!2026',
        ])->assertOk()->json('data.token');

        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/metrics')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['total_revenue_cents', 'total_orders', 'funnel']]);
    }
}
