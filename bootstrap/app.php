<?php

use App\Http\Middleware\AttachGuestCartToken;
use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function (): void {
            RateLimiter::for('api', function (Request $request) {
                return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
            });

            RateLimiter::for('ai', function (Request $request) {
                $limit = (int) config('ai.rate_limit_per_minute', 30);

                return Limit::perMinute($limit)->by($request->user()?->id ?: $request->ip());
            });
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');
        $middleware->statefulApi();
        $middleware->encryptCookies(except: ['voxcart_guest_token']);

        $middleware->web(append: [
            AttachGuestCartToken::class,
            HandleInertiaRequests::class,
        ]);

        $middleware->alias([
            'role' => EnsureUserHasRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if (! $request->expectsJson() && ($status === 405 || $exception instanceof AuthenticationException)) {
                $status = 404;
            }

            $handledStatuses = app()->hasDebugModeEnabled()
                ? [403, 404, 419, 503]
                : [500, 503, 404, 403, 419];

            if (! $request->expectsJson() && in_array($status, $handledStatuses, true)) {
                $inertiaMiddleware = app(HandleInertiaRequests::class);
                Inertia::version(fn () => $inertiaMiddleware->version($request));
                Inertia::share($inertiaMiddleware->share($request));

                return Inertia::render('Errors/Error', [
                    'status' => $status,
                ])
                    ->toResponse($request)
                    ->setStatusCode($status);
            }

            return $response;
        });
    })->create();
