<?php

namespace App\Services\Payment\Gateways;

use App\Models\Order;
use App\Models\Payment;
use App\Services\Payment\Contracts\PaymentGatewayInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SslCommerzGateway implements PaymentGatewayInterface
{
    public function code(): string
    {
        return 'sslcommerz';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        $storeId = config('payment.gateways.sslcommerz.store_id');
        $storePassword = config('payment.gateways.sslcommerz.store_password');

        if (! $storeId || ! $storePassword) {
            throw new RuntimeException('SSLCommerz credentials are not configured in .env.');
        }

        $baseUrl = config('payment.gateways.sslcommerz.sandbox')
            ? 'https://sandbox.sslcommerz.com'
            : 'https://securepay.sslcommerz.com';

        $response = Http::asForm()->timeout(15)->post("{$baseUrl}/gwprocess/v4/api.php", [
            'store_id' => $storeId,
            'store_passwd' => $storePassword,
            'total_amount' => (float) $order->grand_total,
            'currency' => config('voxcart.currency', 'BDT'),
            'tran_id' => $payment->reference,
            'success_url' => url('/orders/'.$order->id),
            'fail_url' => url('/checkout?payment=failed'),
            'cancel_url' => url('/checkout?payment=cancelled'),
            'ipn_url' => url('/api/v1/payments/webhook/sslcommerz'),
            'cus_name' => $order->customer_name,
            'cus_email' => $order->customer_email,
            'cus_phone' => $order->customer_phone,
            'shipping_method' => 'Courier',
            'product_name' => "Order {$order->order_number}",
            'product_category' => 'Ecommerce',
            'product_profile' => 'general',
        ]);

        $data = $response->json() ?? [];

        return [
            'status' => ($data['status'] ?? '') === 'SUCCESS' ? 'initiated' : 'failed',
            'redirect_url' => $data['GatewayPageURL'] ?? null,
            'transaction_id' => $data['sessionkey'] ?? null,
            'raw' => $data,
        ];
    }

    public function verifyWebhook(Request $request): array
    {
        $valId = (string) $request->input('val_id', '');
        $tranId = (string) $request->input('tran_id', '');
        $storeId = config('payment.gateways.sslcommerz.store_id');
        $storePassword = config('payment.gateways.sslcommerz.store_password');

        if (! $valId || ! $storeId || ! $storePassword) {
            return [
                'verified' => false,
                'event_id' => 'ssl-'.$tranId.'-'.now()->timestamp,
                'reference' => $tranId ?: null,
                'transaction_id' => null,
                'status' => 'failed',
                'raw' => $request->all(),
            ];
        }

        $baseUrl = config('payment.gateways.sslcommerz.sandbox')
            ? 'https://sandbox.sslcommerz.com'
            : 'https://securepay.sslcommerz.com';

        $verify = Http::timeout(15)->get("{$baseUrl}/validator/api/validationserverAPI.php", [
            'val_id' => $valId,
            'store_id' => $storeId,
            'store_passwd' => $storePassword,
            'format' => 'json',
        ])->json() ?? [];

        $isValid = in_array($verify['status'] ?? '', ['VALID', 'VALIDATED'], true);

        return [
            'verified' => $isValid,
            'event_id' => 'ssl-'.$valId,
            'reference' => $tranId ?: ($verify['tran_id'] ?? null),
            'transaction_id' => $verify['bank_tran_id'] ?? $valId,
            'status' => $isValid ? 'paid' : 'failed',
            'raw' => $verify,
        ];
    }
}
