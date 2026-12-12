<?php

namespace App\Services\Payment\Gateways;

use App\Models\Order;
use App\Models\Payment;
use App\Services\Payment\Contracts\PaymentGatewayInterface;
use Illuminate\Http\Request;
use RuntimeException;

class BkashGateway implements PaymentGatewayInterface
{
    public function code(): string
    {
        return 'bkash';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        if (! config('payment.gateways.bkash.app_key')) {
            throw new RuntimeException('bKash credentials are not configured in .env.');
        }

        return [
            'status' => 'initiated',
            'redirect_url' => null,
            'transaction_id' => null,
            'raw' => ['note' => 'bKash tokenized checkout requires live sandbox credentials'],
        ];
    }

    public function verifyWebhook(Request $request): array
    {
        $trxId = (string) $request->input('trxID', '');
        $reference = (string) $request->input('merchantInvoiceNumber', '');

        return [
            'verified' => false,
            'event_id' => 'bkash-'.($trxId ?: uniqid()),
            'reference' => $reference ?: null,
            'transaction_id' => $trxId ?: null,
            'status' => 'pending_verification',
            'raw' => $request->all(),
        ];
    }
}
