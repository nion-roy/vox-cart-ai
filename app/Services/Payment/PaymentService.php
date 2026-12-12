<?php

namespace App\Services\Payment;

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\PaymentEvent;
use App\Services\OrderService;
use App\Services\Payment\Contracts\PaymentGatewayInterface;
use App\Services\Payment\Gateways\BkashGateway;
use App\Services\Payment\Gateways\CodGateway;
use App\Services\Payment\Gateways\SslCommerzGateway;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

class PaymentService
{
    public function __construct(
        private readonly OrderService $orderService,
    ) {}

    public function gateway(string $provider): PaymentGatewayInterface
    {
        return match ($provider) {
            'cod' => new CodGateway(),
            'sslcommerz' => new SslCommerzGateway(),
            'bkash' => new BkashGateway(),
            default => throw new InvalidArgumentException("Unsupported payment gateway: {$provider}"),
        };
    }

    /**
     * @return array<string, mixed>
     *
     * @throws Throwable
     */
    public function initiate(Order $order, string $provider): array
    {
        DB::beginTransaction();

        try {
            $gateway = $this->gateway($provider);

            $payment = Payment::query()->create([
                'order_id' => $order->id,
                'gateway' => $gateway->code(),
                'reference' => 'PAY-'.now()->format('YmdHis').'-'.strtoupper(Str::random(6)),
                'amount' => $order->grand_total,
                'currency' => config('voxcart.currency', 'BDT'),
                'status' => 'pending',
            ]);

            $result = $gateway->initiate($order, $payment);

            $payment->update([
                'status' => $result['status'],
                'transaction_id' => $result['transaction_id'],
                'metadata' => $result['raw'],
            ]);

            PaymentAttempt::query()->create([
                'payment_id' => $payment->id,
                'status' => $result['status'],
                'request_payload' => ['order_id' => $order->id, 'amount' => $order->grand_total],
                'response_payload' => $result['raw'],
            ]);

            DB::commit();

            return [
                'payment_id' => $payment->id,
                'reference' => $payment->reference,
                'status' => $payment->status,
                'redirect_url' => $result['redirect_url'],
            ];
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Process payment gateway webhook idempotently.
     *
     * @throws Throwable
     */
    public function handleWebhook(string $provider, Request $request): array
    {
        $gateway = $this->gateway($provider);
        $verified = $gateway->verifyWebhook($request);

        $existingEvent = PaymentEvent::query()
            ->where('provider_event_id', $verified['event_id'])
            ->first();

        if ($existingEvent && $existingEvent->processed_at !== null) {
            return ['status' => 'already_processed', 'event_id' => $verified['event_id']];
        }

        DB::beginTransaction();

        try {
            $payment = $verified['reference']
                ? Payment::query()->where('reference', $verified['reference'])->lockForUpdate()->first()
                : null;

            $event = PaymentEvent::query()->updateOrCreate(
                ['provider_event_id' => $verified['event_id']],
                [
                    'gateway' => $provider,
                    'payment_id' => $payment?->id,
                    'event_type' => $verified['status'],
                    'payload' => $verified['raw'],
                ]
            );

            if ($payment && $verified['verified'] && $payment->status !== 'paid') {
                $payment->update([
                    'status' => 'paid',
                    'transaction_id' => $verified['transaction_id'] ?? $payment->transaction_id,
                    'paid_at' => now(),
                ]);

                $order = $payment->order()->lockForUpdate()->first();
                if ($order) {
                    $order->update(['payment_status' => 'paid']);
                    if ($order->status === 'pending') {
                        $this->orderService->transitionStatus($order, 'confirmed', null, 'Confirmed via verified payment webhook');
                    }
                }
            } elseif ($payment && ! $verified['verified']) {
                $payment->update(['status' => 'failed']);
            }

            $event->update(['processed_at' => now()]);

            DB::commit();

            return [
                'status' => $verified['verified'] ? 'processed' : 'verification_failed',
                'event_id' => $verified['event_id'],
            ];
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
