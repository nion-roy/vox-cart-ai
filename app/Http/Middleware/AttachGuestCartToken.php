<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AttachGuestCartToken
{
    /**
     * Ensure every visitor has a stable guest cart token cookie when unauthenticated.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $cookieName = (string) config('voxcart.guest_cart_cookie', 'voxcart_guest_token');

        if (! $request->cookie($cookieName)) {
            $token = Str::uuid()->toString();
            $request->attributes->set($cookieName, $token);

            $response = $next($request);
            $ttlMinutes = (int) config('voxcart.guest_cart_ttl_days', 30) * 24 * 60;

            return $response->withCookie(
                Cookie::make($cookieName, $token, $ttlMinutes, '/', null, $request->isSecure(), true, false, 'lax')
            );
        }

        return $next($request);
    }
}
