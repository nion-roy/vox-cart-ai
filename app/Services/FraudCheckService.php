<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class FraudCheckService
{
    /**
     * Check customer delivery success rate & per-courier breakdown via 3rd-party API
     * (with local order history fallback when API key is not configured).
     *
     * @return array{
     *   phone: string,
     *   overall_success_rate: int|null,
     *   risk_level: string,
     *   total_parcels: int,
     *   total_delivered: int,
     *   total_cancelled: int,
     *   couriers: array<string, array{total: int, delivered: int, cancelled: int, success_rate: int}>,
     *   source: string
     * }
     */
    public function checkPhone(string $phone, bool $forceRefresh = false): array
    {
        $normalizedPhone = $this->normalizePhone($phone);
        if ($normalizedPhone === '') {
            return $this->emptyResult($phone);
        }

        $cacheKey = "fraud_check:{$normalizedPhone}";
        if ($forceRefresh) {
            Cache::forget($cacheKey);
        }

        $ttl = (int) config('courier.fraud_check.cache_ttl_seconds', 21600);

        return Cache::remember($cacheKey, $ttl, function () use ($normalizedPhone): array {
            $apiKey = (string) config('courier.fraud_check.api_key');
            $baseUrl = (string) config('courier.fraud_check.base_url');

            if (config('courier.fraud_check.enabled', true) && $apiKey !== '' && $baseUrl !== '') {
                $apiResult = $this->queryThirdPartyApi($baseUrl, $apiKey, $normalizedPhone);
                if ($apiResult !== null) {
                    return $apiResult;
                }
            }

            return $this->computeFromLocalHistory($normalizedPhone);
        });
    }

    /**
     * Batch-lookup summaries for a list of phone numbers on the Orders table.
     *
     * @param  list<string>  $phones
     * @return array<string, array<string, mixed>>
     */
    public function checkPhonesBatch(array $phones): array
    {
        $uniquePhones = array_values(array_unique(array_filter($phones)));
        $results = [];

        foreach ($uniquePhones as $phone) {
            $results[$phone] = $this->checkPhone($phone);
        }

        return $results;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function queryThirdPartyApi(string $baseUrl, string $apiKey, string $phone): ?array
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$apiKey}",
                'Accept' => 'application/json',
            ])
                ->timeout((int) config('courier.fraud_check.timeout', 8))
                ->post($baseUrl, ['phone' => $phone]);

            if (! $response->successful()) {
                return null;
            }

            $data = $response->json('courierData') ?? $response->json('data') ?? $response->json();
            if (! is_array($data)) {
                return null;
            }

            $couriers = [];
            $totalParcels = 0;
            $totalDelivered = 0;
            $totalCancelled = 0;

            foreach ($data as $key => $stats) {
                if (strtolower((string) $key) === 'summary' || ! is_array($stats)) {
                    continue;
                }

                $total = (int) ($stats['total_parcel'] ?? $stats['total'] ?? 0);
                $delivered = (int) ($stats['success_parcel'] ?? $stats['delivered'] ?? 0);
                $cancelled = (int) ($stats['cancelled_parcel'] ?? $stats['cancelled'] ?? 0);
                $rate = $total > 0 ? (int) round(($delivered / $total) * 100) : 0;

                if ($total > 0) {
                    $couriers[ucfirst((string) $key)] = [
                        'total' => $total,
                        'delivered' => $delivered,
                        'cancelled' => $cancelled,
                        'success_rate' => $rate,
                    ];
                }

                $totalParcels += $total;
                $totalDelivered += $delivered;
                $totalCancelled += $cancelled;
            }

            if (isset($data['summary']) && is_array($data['summary'])) {
                $totalParcels = (int) ($data['summary']['total_parcel'] ?? $totalParcels);
                $totalDelivered = (int) ($data['summary']['success_parcel'] ?? $totalDelivered);
                $totalCancelled = (int) ($data['summary']['cancelled_parcel'] ?? $totalCancelled);
            }

            $overallRate = $totalParcels > 0 ? (int) round(($totalDelivered / $totalParcels) * 100) : null;

            return [
                'phone' => $phone,
                'overall_success_rate' => $overallRate,
                'risk_level' => $this->resolveRiskLevel($overallRate, $totalParcels),
                'total_parcels' => $totalParcels,
                'total_delivered' => $totalDelivered,
                'total_cancelled' => $totalCancelled,
                'couriers' => $couriers,
                'source' => 'third_party_api',
            ];
        } catch (Throwable $e) {
            Log::warning('Fraud check API error', ['phone' => $phone, 'error' => $e->getMessage()]);

            return null;
        }
    }

    /**
     * Compute real delivery vs cancellation history from our own orders + shipments tables.
     *
     * @return array<string, mixed>
     */
    private function computeFromLocalHistory(string $phone): array
    {
        $orders = Order::query()
            ->select(['id', 'status'])
            ->with('shipment:shipments.id,shipments.order_id,shipments.courier_name')
            ->where('customer_phone', 'like', '%'.substr($phone, -10))
            ->get();

        $totalParcels = $orders->count();
        $totalDelivered = $orders->where('status', 'delivered')->count();
        $totalCancelled = $orders->whereIn('status', ['cancelled', 'returned'])->count();

        $couriers = [];
        foreach ($orders->groupBy(fn ($o) => $o->shipment?->courier_name ?? 'Direct / Unassigned') as $courierName => $group) {
            $cTotal = $group->count();
            $cDelivered = $group->where('status', 'delivered')->count();
            $cCancelled = $group->whereIn('status', ['cancelled', 'returned'])->count();
            $couriers[(string) $courierName] = [
                'total' => $cTotal,
                'delivered' => $cDelivered,
                'cancelled' => $cCancelled,
                'success_rate' => $cTotal > 0 ? (int) round(($cDelivered / $cTotal) * 100) : 0,
            ];
        }

        $completedOrFailed = $totalDelivered + $totalCancelled;
        $overallRate = $completedOrFailed > 0
            ? (int) round(($totalDelivered / $completedOrFailed) * 100)
            : null;

        return [
            'phone' => $phone,
            'overall_success_rate' => $overallRate,
            'risk_level' => $this->resolveRiskLevel($overallRate, $completedOrFailed),
            'total_parcels' => $totalParcels,
            'total_delivered' => $totalDelivered,
            'total_cancelled' => $totalCancelled,
            'couriers' => $couriers,
            'source' => 'local_history',
        ];
    }

    private function resolveRiskLevel(?int $rate, int $sampleSize): string
    {
        if ($sampleSize === 0 || $rate === null) {
            return 'new';
        }
        if ($rate >= 80) {
            return 'low';
        }
        if ($rate >= 50) {
            return 'medium';
        }

        return 'high';
    }

    private function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '880')) {
            return '0'.substr($digits, 3);
        }

        return $digits;
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyResult(string $phone): array
    {
        return [
            'phone' => $phone,
            'overall_success_rate' => null,
            'risk_level' => 'new',
            'total_parcels' => 0,
            'total_delivered' => 0,
            'total_cancelled' => 0,
            'couriers' => [],
            'source' => 'local_history',
        ];
    }
}
