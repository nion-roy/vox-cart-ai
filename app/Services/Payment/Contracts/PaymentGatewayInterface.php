<?php

namespace App\Services\Payment\Contracts;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    public function code(): string;

    /**
     * Initiate a payment session for the given order.
     *
     * @return array{status: string, redirect_url: string|null, transaction_id: string|null, raw: array<string, mixed>}
     */
    public function initiate(Order $order, Payment $payment): array;

    /**
     * Verify an incoming webhook/IPN payload from the gateway.
     *
     * @return array{verified: bool, event_id: string, reference: string|null, transaction_id: string|null, status: string, raw: array<string, mixed>}
     */
    public function verifyWebhook(Request $request): array;
}
