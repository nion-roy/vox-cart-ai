<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ $meta['title'] ?? config('app.name', 'VoxCart AI') }}</title>
        @php
            $forwardedProto = request()->header('X-Forwarded-Proto');
            $reqScheme = $forwardedProto ? trim(explode(',', $forwardedProto)[0]) : request()->getScheme();
            $forwardedHost = request()->header('X-Forwarded-Host');
            $reqHost = $forwardedHost ? trim(explode(',', $forwardedHost)[0]) : request()->getHttpHost();
            $reqOrigin = "{$reqScheme}://{$reqHost}";

            $seoTitle = $meta['title'] ?? config('app.name', 'VoxCart AI');
            $seoDescription = $meta['description'] ?? 'AI voice-first commerce in Bangla and English. Search, compare, and order naturally.';
            $rawSeoImage = $meta['image'] ?? 'images/product-placeholder.svg';
            $seoImage = \Illuminate\Support\Str::startsWith($rawSeoImage, ['http://', 'https://'])
                ? $rawSeoImage
                : $reqOrigin . '/' . ltrim($rawSeoImage, '/');
            $seoUrl = $meta['url'] ?? ($reqOrigin . '/' . ltrim(request()->path(), '/'));
            $seoType = $meta['type'] ?? 'website';
        @endphp
        <meta name="description" content="{{ $seoDescription }}">
        <link rel="canonical" href="{{ $seoUrl }}">
        <meta property="og:site_name" content="{{ config('app.name', 'VoxCart AI') }}">
        <meta property="og:type" content="{{ $seoType }}">
        <meta property="og:title" content="{{ $seoTitle }}">
        <meta property="og:description" content="{{ $seoDescription }}">
        <meta property="og:url" content="{{ $seoUrl }}">
        <meta property="og:image" content="{{ $seoImage }}">
        <meta property="og:image:secure_url" content="{{ $seoImage }}">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:alt" content="{{ $seoTitle }}">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="{{ $seoTitle }}">
        <meta name="twitter:description" content="{{ $seoDescription }}">
        <meta name="twitter:image" content="{{ $seoImage }}">

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased bg-slate-50 text-slate-900 selection:bg-indigo-600 selection:text-white">
        @inertia
    </body>
</html>
