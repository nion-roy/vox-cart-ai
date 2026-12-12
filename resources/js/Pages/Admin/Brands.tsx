import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface BrandRow {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    products_count: number;
}

export default function Brands({ brands }: { brands: { data: BrandRow[] } }) {
    const { data, setData, post, processing, reset } = useForm({
        name: '',
        description: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/brands', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Brands">
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-base">Add Brand</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <Input
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Brand name"
                                required
                            />
                            <Input
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Description (optional)"
                            />
                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Saving...' : 'Create Brand'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="overflow-x-auto rounded-2xl border border-border bg-card lg:col-span-2">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">Brand</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3">Products</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {brands.data.map((b) => (
                                <tr key={b.id}>
                                    <td className="px-4 py-3 font-medium">{b.name}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{b.slug}</td>
                                    <td className="px-4 py-3">{b.products_count}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={b.is_active ? 'success' : 'secondary'}>
                                            {b.is_active ? 'active' : 'inactive'}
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
