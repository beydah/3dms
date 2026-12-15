<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->isProduction());

        RateLimiter::for('api', static function (Request $request): Limit {
            return Limit::perMinute(120)->by(
                (string) ($request->user()?->getKey() ?: $request->ip())
            );
        });

        RateLimiter::for('auth', static function (Request $request): Limit {
            return Limit::perMinute(15)->by((string) $request->ip());
        });

        RateLimiter::for('uploads', static function (Request $request): Limit {
            return Limit::perMinute(10)->by(
                (string) ($request->user()?->getKey() ?: $request->ip())
            );
        });

        RateLimiter::for('downloads', static function (Request $request): Limit {
            return Limit::perMinute(20)->by(
                (string) ($request->user()?->getKey() ?: $request->ip())
            );
        });
    }
}
