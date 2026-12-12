import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/lib/utils';

interface ShippingMethodRow {
    id: number;
    name: string;
    code: string;
    charge: number;
    estimated_days: string | null;
    is_active: boolean;
    zone?: { name: string } | null;
}

export default function Shipping({ methods }: { methods: ShippingMethodRow[] }) {
    const { data, setData, post, processing, reset } = useForm({
        name: '',
        code: '',
        charge: '60',
        estimated_days: '2-3 business days',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/shipping', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Shipping Methods">
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-base">Add Shipping Method</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Method name" required />
                            <Input value={data.code} onChange={(e) => setData('code', e.target.value)} placeholder="Code (e.g. same_day)" required />
                            <Input type="number" value={data.charge} onChange={(e) => setData('charge', e.target.value)} placeholder="Charge" required />
                            <Input value={data.estimated_days} onChange={(e) => setData('estimated_days', e.target.value)} placeholder="Estimated delivery" />
                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Saving...' : 'Add Method'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="overflow-x-auto rounded-2xl border border-border bg-card lg:col-span-2">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">Method</th>
                                <th className="px-4 py-3">Code</th>
                                <th className="px-4 py-3">Charge</th>
                                <th className="px-4 py-3">ETA</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {methods.map((m) => (
                                <tr key={m.id}>
                                    <td className="px-4 py-3 font-medium">{m.name}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{m.code}</td>
                                    <td className="px-4 py-3 font-semibold">{formatPrice(m.charge)}</td>
                                    <td className="px-4 py-3 text-xs text-muted-foreground">{m.estimated_days ?? '-'}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={m.is_active ? 'success' : 'secondary'}>
                                            {m.is_active ? 'active' : 'inactive'}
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
