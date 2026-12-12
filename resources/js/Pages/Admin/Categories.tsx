import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CategoryRow {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    is_featured: boolean;
    products_count: number;
}

export default function Categories({ categories }: { categories: { data: CategoryRow[] } }) {
    const { data, setData, post, processing, reset } = useForm({
        name: '',
        description: '',
        is_featured: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/categories', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Categories">
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-base">Add Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <Input
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Category name"
                                required
                            />
                            <Input
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Short description (optional)"
                            />
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={data.is_featured}
                                    onChange={(e) => setData('is_featured', e.target.checked)}
                                />
                                Featured on home page
                            </label>
                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Saving...' : 'Create Category'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="overflow-x-auto rounded-2xl border border-border bg-card lg:col-span-2">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3">Products</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {categories.data.map((c) => (
                                <tr key={c.id}>
                                    <td className="px-4 py-3 font-medium">
                                        {c.name}{' '}
                                        {c.is_featured && <Badge variant="secondary">Featured</Badge>}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{c.slug}</td>
                                    <td className="px-4 py-3">{c.products_count}</td>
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
