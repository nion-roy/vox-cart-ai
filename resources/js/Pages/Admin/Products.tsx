import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Filter, FolderTree, Package, RotateCcw, Tag } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { formatPrice } from '@/lib/utils';

interface AdminProductRow {
    id: number;
    name: string;
    sku: string;
    price: number;
    sale_price: number | null;
    status: string;
    sales_count: number;
    category?: { name: string } | null;
    brand?: { name: string } | null;
}

interface ProductsProps {
    products: LaravelPaginator<AdminProductRow>;
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    filters?: {
        search?: string;
        category_id?: string;
        brand_id?: string;
        per_page?: number;
    };
}

export default function Products({ products, categories, brands, filters = {} }: ProductsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [categoryId, setCategoryId] = useState(filters.category_id ?? '');
    const [brandId, setBrandId] = useState(filters.brand_id ?? '');

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        sku: '',
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        brand_id: brands[0]?.id ? String(brands[0].id) : '',
        price: '',
        sale_price: '',
        quantity: '10',
        short_description: '',
        image_url: '',
        video_url: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/products', {
            onSuccess: () => reset('name', 'sku', 'price', 'sale_price', 'short_description', 'image_url', 'video_url'),
        });
    };

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/products',
            {
                search: search || undefined,
                category_id: categoryId || undefined,
                brand_id: brandId || undefined,
                per_page: products?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setCategoryId('');
        setBrandId('');
        router.get('/admin/products');
    };

    const currentPage = products.current_page ?? 1;
    const perPage = products.per_page ?? 10;

    return (
        <AdminLayout
            title="Products"
            subtitle="Manage catalog products, pricing, SKUs, and stock levels"
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-base">Create Product</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <div>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Product name"
                                    error={errors.name}
                                    required
                                />
                            </div>
                            <div>
                                <Input
                                    value={data.sku}
                                    onChange={(e) => setData('sku', e.target.value)}
                                    placeholder="SKU (e.g. SAM-A35-128)"
                                    error={errors.sku}
                                    required
                                />
                            </div>
                            <SearchableSelect
                                leftIcon={FolderTree}
                                value={data.category_id}
                                onChange={(val) => setData('category_id', val)}
                                placeholder="Select Category"
                                options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
                            />
                            <SearchableSelect
                                leftIcon={Tag}
                                value={data.brand_id}
                                onChange={(val) => setData('brand_id', val)}
                                placeholder="Select Brand"
                                options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <Input
                                    type="number"
                                    value={data.price}
                                    onChange={(e) => setData('price', e.target.value)}
                                    placeholder="Price"
                                    required
                                />
                                <Input
                                    type="number"
                                    value={data.sale_price}
                                    onChange={(e) => setData('sale_price', e.target.value)}
                                    placeholder="Sale price"
                                />
                            </div>
                            <Input
                                type="number"
                                value={data.quantity}
                                onChange={(e) => setData('quantity', e.target.value)}
                                placeholder="Initial stock quantity"
                                required
                            />
                            <Input
                                value={data.short_description}
                                onChange={(e) => setData('short_description', e.target.value)}
                                placeholder="Short description"
                            />
                            <Input
                                type="url"
                                value={data.image_url}
                                onChange={(e) => setData('image_url', e.target.value)}
                                placeholder="Image URL (optional)"
                                error={errors.image_url}
                            />
                            <Input
                                type="url"
                                value={data.video_url}
                                onChange={(e) => setData('video_url', e.target.value)}
                                placeholder="Video URL (YouTube/MP4, optional)"
                                error={errors.video_url}
                            />
                            <Button type="submit" className="w-full" loading={processing}>
                                {processing ? 'Creating...' : 'Create Product'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card className="overflow-hidden p-0 lg:col-span-2">
                    <div className="border-b border-slate-100 bg-white p-4">
                        <form
                            onSubmit={handleFilter}
                            className="flex w-full flex-col items-stretch gap-3 xl:flex-row xl:items-center"
                        >
                            <TableSearch
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name or SKU..."
                                perPage={perPage}
                            />

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex xl:items-center">
                                <div className="w-full xl:w-40">
                                    <SearchableSelect
                                        leftIcon={FolderTree}
                                        value={categoryId}
                                        onChange={setCategoryId}
                                        placeholder="All Categories"
                                        allowClear
                                        options={categories.map((c) => ({
                                            value: String(c.id),
                                            label: c.name,
                                        }))}
                                    />
                                </div>
                                <div className="w-full xl:w-36">
                                    <SearchableSelect
                                        leftIcon={Tag}
                                        value={brandId}
                                        onChange={setBrandId}
                                        placeholder="All Brands"
                                        allowClear
                                        options={brands.map((b) => ({
                                            value: String(b.id),
                                            label: b.name,
                                        }))}
                                    />
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center space-x-2">
                                <Button type="submit" className="flex-1 sm:flex-initial">
                                    <Filter className="h-4 w-4" />
                                    Filter
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleReset}
                                    className="flex-1 sm:flex-initial"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="w-12 px-3 py-3 text-center">SL</th>
                                    <th className="px-4 py-3">Product</th>
                                    <th className="px-4 py-3">SKU</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3 text-right">Price</th>
                                    <th className="px-4 py-3 text-center">Status</th>
                                    <th className="px-4 py-3 text-right">Sales</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {products.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400">
                                            <Package size={32} className="mx-auto mb-2 text-slate-300" />
                                            No products found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    products.data.map((p, index) => (
                                        <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                                            <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                {(currentPage - 1) * perPage + index + 1}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                                            <td className="px-4 py-3 font-mono text-slate-500">{p.sku}</td>
                                            <td className="px-4 py-3">{p.category?.name ?? '-'}</td>
                                            <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                                                {formatPrice(p.sale_price ?? p.price)}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <Badge variant={p.status === 'active' ? 'success' : 'secondary'}>
                                                    {p.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">{p.sales_count}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination pagination={products} />
                </Card>
            </div>
        </AdminLayout>
    );
}
