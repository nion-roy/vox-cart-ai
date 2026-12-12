import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/lib/utils';

interface CouponRow {
    id: number;
    code: string;
    name: string;
    type: 'fixed' | 'percentage';
    value: number;
    min_order_amount: number;
    used_count: number;
    usage_limit: number | null;
    is_active: boolean;
}

export default function Coupons({ coupons }: { coupons: { data: CouponRow[] } }) {
    const { data, setData, post, processing, reset } = useForm({
        code: '',
        name: '',
        type: 'percentage',
        value: '10',
        min_order_amount: '500',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/coupons', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Coupons">
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-base">Create Coupon</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <Input value={data.code} onChange={(e) => setData('code', e.target.value)} placeholder="Code (e.g. SAVE15)" required />
                            <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Display name" required />
                            <select
                                value={data.type}
                                onChange={(e) => setData('type', e.target.value)}
                                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                            >
                                <option value="percentage">Percentage (%)</option>
                                <option value="fixed">Fixed Amount</option>
                            </select>
                            <Input type="number" value={data.value} onChange={(e) => setData('value', e.target.value)} placeholder="Value" required />
                            <Input type="number" value={data.min_order_amount} onChange={(e) => setData('min_order_amount', e.target.value)} placeholder="Min order amount" />
                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Creating...' : 'Create Coupon'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="overflow-x-auto rounded-2xl border border-border bg-card lg:col-span-2">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">Code</th>
                                <th className="px-4 py-3">Discount</th>
                                <th className="px-4 py-3">Min Order</th>
                                <th className="px-4 py-3">Used</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {coupons.data.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3 font-semibold">{c.code}</td>
                                    <td className="px-4 py-3">
                                        {c.type === 'percentage' ? `${c.value}%` : formatPrice(c.value)}
                                    </td>
                                    <td className="px-4 py-3">{formatPrice(c.min_order_amount)}</td>
                                    <td className="px-4 py-3">
                                        {c.used_count} / {c.usage_limit ?? '∞'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={c.is_active ? 'success' : 'secondary'}>
                                            {c.is_active ? 'active' : 'inactive'}
                                        </Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
