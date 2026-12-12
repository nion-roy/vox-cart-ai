<?php

namespace App\Services\Payment\Gateways;

use App\Models\Order;
use App\Models\Payment;
use App\Services\Payment\Contracts\PaymentGatewayInterface;
use Illuminate\Http\Request;

class CodGateway implements PaymentGatewayInterface
{
    public function code(): string
    {
        return 'cod';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        return [
            'status' => 'pending',
            'redirect_url' => null,
            'transaction_id' => $payment->reference,
            'raw' => ['mode' => 'cash_on_delivery'],
        ];
    }

    public function verifyWebhook(Request $request): array
    {
        return [
            'verified' => false,
            'event_id' => 'cod-noop',
            'reference' => null,
            'transaction_id' => null,
            'status' => 'ignored',
            'raw' => [],
        ];
    }
}
