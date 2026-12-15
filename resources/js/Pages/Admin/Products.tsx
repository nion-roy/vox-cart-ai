import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Boxes,
    DollarSign,
    Eye,
    Filter,
    FolderTree,
    Layers,
    Package,
    Pencil,
    Plus,
    RotateCcw,
    Tag,
    Trash2,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { formatPrice } from '@/lib/utils';

interface ProductProfitLoss {
    units_sold: number;
    revenue: number;
    cogs: number;
    loss_units: number;
    loss_cost: number;
    net_profit: number;
}

interface ProductStockSummary {
    total: number;
    reserved: number;
    available: number;
    is_low: boolean;
    is_out: boolean;
    cost_value: number;
}

interface AdminProductRow {
    id: number;
    name: string;
    slug: string;
    sku: string;
    product_type: 'single' | 'variable';
    price: number;
    sale_price: number | null;
    cost_price: number;
    status: string;
    is_preorder: boolean;
    sales_count: number;
    category?: { id: number; name: string } | null;
    brand?: { id: number; name: string } | null;
    images?: Array<{ id: number; url: string; media_type: string; is_primary: boolean }>;
    variants?: Array<{ id: number; name: string; sku: string; is_active: boolean }>;
    profit_loss?: ProductProfitLoss;
    stock_summary?: ProductStockSummary;
}

interface GlobalSummary {
    total_products: number;
    active_products: number;
    preorder_products: number;
    variable_products: number;
    low_stock_alerts: number;
    total_available_units: number;
    total_cost_value: number;
    total_retail_value: number;
    total_revenue: number;
    total_cogs: number;
    total_loss_cost: number;
    net_profit: number;
}

interface ProductsProps {
    products: LaravelPaginator<AdminProductRow>;
    summary: GlobalSummary;
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    filters?: {
        search?: string;
        category_id?: string;
        brand_id?: string;
        status?: string;
        product_type?: string;
        preorder?: string;
        stock_status?: string;
        per_page?: number;
    };
}

export default function Products({ products, summary, categories, brands, filters = {} }: ProductsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [categoryId, setCategoryId] = useState(filters.category_id ?? '');
    const [brandId, setBrandId] = useState(filters.brand_id ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [productType, setProductType] = useState(filters.product_type ?? '');
    const [preorder, setPreorder] = useState(filters.preorder ?? '');
    const [stockStatus, setStockStatus] = useState(filters.stock_status ?? '');
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingProduct, setDeletingProduct] = useState<AdminProductRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/products',
            {
                search: search || undefined,
                category_id: categoryId || undefined,
                brand_id: brandId || undefined,
                status: status || undefined,
                product_type: productType || undefined,
                preorder: preorder || undefined,
                stock_status: stockStatus || undefined,
                per_page: products?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setCategoryId('');
        setBrandId('');
        setStatus('');
        setProductType('');
        setPreorder('');
        setStockStatus('');
        router.get('/admin/products');
    };

    const confirmDelete = () => {
        if (!deletingProduct) return;
        setDeleteProcessing(true);
        router.delete(`/admin/products/${deletingProduct.slug}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteProcessing(false);
                setDeleteOpen(false);
            },
        });
    };

    const currentPage = products.current_page ?? 1;
    const perPage = products.per_page ?? 10;

    return (
        <AdminLayout
            title="Products & Profit Overview"
            subtitle="Manage single & variable products, pre-orders, stock levels, and real-time profit/loss"
            headerActions={
                <Link href="/admin/products/create">
                    <Button>
                        <Plus />
                        Create Product
                    </Button>
                </Link>
            }
        >
            <div className="space-y-6">
                {/* At-a-Glance Global Profit/Loss & Inventory KPIs */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Catalog Overview</span>
                                <Package className="h-4 w-4 text-primary" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {summary.total_products} Products
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                {summary.variable_products} variable • {summary.preorder_products} pre-order
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Inventory Value (Cost)</span>
                                <Boxes className="h-4 w-4 text-indigo-600" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatPrice(summary.total_cost_value)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                Retail: {formatPrice(summary.total_retail_value)} • {summary.low_stock_alerts} low stock
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Realized Revenue</span>
                                <DollarSign className="h-4 w-4 text-sky-600" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatPrice(summary.total_revenue)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                COGS: {formatPrice(summary.total_cogs)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Stock Damage / Loss</span>
                                <AlertTriangle className="h-4 w-4 text-amber-600" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-red-600">
                                {formatPrice(summary.total_loss_cost)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                Recorded damage & missing stock cost
                            </div>
                        </CardContent>
                    </Card>

                    <Card
                        className={
                            summary.net_profit >= 0
                                ? 'border-emerald-200 bg-emerald-50/40'
                                : 'border-red-200 bg-red-50/40'
                        }
                    >
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                                <span>Net Profit / Loss</span>
                                {summary.net_profit >= 0 ? (
                                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                                ) : (
                                    <TrendingDown className="h-4 w-4 text-red-600" />
                                )}
                            </div>
                            <div
                                className={`mt-1 text-xl font-bold ${
                                    summary.net_profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                                }`}
                            >
                                {summary.net_profit >= 0 ? '+' : ''}
                                {formatPrice(summary.net_profit)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-600">
                                Revenue − COGS − Stock Loss
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters & Table */}
                <Card className="h-fit overflow-hidden p-0">
                    <div className="border-b border-slate-100 bg-white p-4">
                        <form onSubmit={handleFilter} className="space-y-3">
                            <div className="flex w-full flex-col items-stretch gap-3 xl:flex-row xl:items-center">
                                <TableSearch
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by product name, SKU, or variant SKU..."
                                    perPage={perPage}
                                />

                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:items-center">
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
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                                    <div className="sm:w-40">
                                        <SearchableSelect
                                            value={productType}
                                            onChange={setProductType}
                                            placeholder="All Types"
                                            allowClear
                                            options={[
                                                { value: 'single', label: 'Single Product' },
                                                { value: 'variable', label: 'Multiple Variants' },
                                            ]}
                                        />
                                    </div>

                                    <div className="sm:w-40">
                                        <SearchableSelect
                                            value={preorder}
                                            onChange={setPreorder}
                                            placeholder="Pre-Order: All"
                                            allowClear
                                            options={[
                                                { value: '1', label: 'Pre-Order Enabled' },
                                                { value: '0', label: 'Regular Only' },
                                            ]}
                                        />
                                    </div>

                                    <div className="sm:w-40">
                                        <SearchableSelect
                                            value={stockStatus}
                                            onChange={setStockStatus}
                                            placeholder="All Stock Levels"
                                            allowClear
                                            options={[
                                                { value: 'in_stock', label: 'In Stock' },
                                                { value: 'low', label: 'Low Stock' },
                                                { value: 'out', label: 'Out of Stock' },
                                            ]}
                                        />
                                    </div>

                                    <div className="sm:w-36">
                                        <SearchableSelect
                                            value={status}
                                            onChange={setStatus}
                                            placeholder="All Statuses"
                                            allowClear
                                            options={[
                                                { value: 'active', label: 'Active' },
                                                { value: 'draft', label: 'Draft' },
                                                { value: 'inactive', label: 'Inactive' },
                                            ]}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button type="submit">
                                        <Filter />
                                        Filter
                                    </Button>
                                    <Button type="button" variant="secondary" onClick={handleReset}>
                                        <RotateCcw />
                                        Reset
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="w-12 px-3 py-3 text-center">SL</th>
                                    <th className="px-4 py-3">Product & Type</th>
                                    <th className="px-4 py-3">SKU</th>
                                    <th className="px-4 py-3 text-right">Cost / Price</th>
                                    <th className="px-4 py-3 text-center">Stock</th>
                                    <th className="px-4 py-3 text-right">Sold / Loss</th>
                                    <th className="px-4 py-3 text-right">Net Profit / Loss</th>
                                    <th className="px-4 py-3 text-center">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {products.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="py-12 text-center text-slate-400">
                                            <Package size={32} className="mx-auto mb-2 text-slate-300" />
                                            No products found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    products.data.map((p, index) => {
                                        const thumb =
                                            p.images?.find((i) => i.media_type === 'image' && i.is_primary)?.url ??
                                            p.images?.find((i) => i.media_type === 'image')?.url;
                                        const selling = Number(
                                            p.sale_price && Number(p.sale_price) > 0 ? p.sale_price : p.price
                                        );
                                        const unitProfit = selling - Number(p.cost_price);
                                        const pnl = p.profit_loss ?? {
                                            units_sold: 0,
                                            revenue: 0,
                                            cogs: 0,
                                            loss_units: 0,
                                            loss_cost: 0,
                                            net_profit: 0,
                                        };
                                        const stock = p.stock_summary ?? {
                                            total: 0,
                                            reserved: 0,
                                            available: 0,
                                            is_low: false,
                                            is_out: true,
                                            cost_value: 0,
                                        };

                                        return (
                                            <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                    {(currentPage - 1) * perPage + index + 1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        {thumb ? (
                                                            <img
                                                                src={thumb}
                                                                alt={p.name}
                                                                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                                                                <Package className="h-4 w-4" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <Link
                                                                href={`/admin/products/${p.slug}`}
                                                                className="font-semibold text-slate-900 hover:text-primary hover:underline"
                                                            >
                                                                {p.name}
                                                            </Link>
                                                            <div className="mt-1 flex flex-wrap items-center gap-1">
                                                                {p.category?.name && (
                                                                    <span className="text-[11px] text-slate-500">
                                                                        {p.category.name}
                                                                    </span>
                                                                )}
                                                                {p.product_type === 'variable' && (
                                                                    <Badge variant="outline" className="text-[10px]">
                                                                        <Layers className="mr-1 h-2.5 w-2.5" />
                                                                        {p.variants?.length ?? 0} Variants
                                                                    </Badge>
                                                                )}
                                                                {p.is_preorder && (
                                                                    <Badge variant="warning" className="text-[10px]">
                                                                        Pre-Order
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-slate-500">{p.sku}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="font-mono font-semibold text-slate-900">
                                                        {formatPrice(selling)}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-slate-500">
                                                        Cost: {formatPrice(p.cost_price)} (
                                                        <span
                                                            className={
                                                                unitProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                                                            }
                                                        >
                                                            {unitProfit >= 0 ? '+' : ''}
                                                            {formatPrice(unitProfit)}
                                                        </span>
                                                        )
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge
                                                        variant={
                                                            stock.is_out
                                                                ? 'destructive'
                                                                : stock.is_low
                                                                  ? 'warning'
                                                                  : 'success'
                                                        }
                                                    >
                                                        {stock.available} avail
                                                    </Badge>
                                                    {stock.reserved > 0 && (
                                                        <div className="mt-0.5 text-[10px] text-slate-500">
                                                            {stock.reserved} reserved
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    <div className="text-slate-900">{pnl.units_sold} sold</div>
                                                    {pnl.loss_units > 0 && (
                                                        <div className="text-[11px] text-red-600">
                                                            -{pnl.loss_units} lost ({formatPrice(pnl.loss_cost)})
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div
                                                        className={`font-mono font-bold ${
                                                            pnl.net_profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                                                        }`}
                                                    >
                                                        {pnl.net_profit >= 0 ? '+' : ''}
                                                        {formatPrice(pnl.net_profit)}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-slate-500">
                                                        Rev: {formatPrice(pnl.revenue)}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge variant={p.status === 'active' ? 'success' : 'secondary'}>
                                                        {p.status}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Link href={`/admin/products/${p.slug}`}>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="outline"
                                                                title="Details, Stock & Profit/Loss"
                                                            >
                                                                <Eye />
                                                            </Button>
                                                        </Link>
                                                        <Link href={`/admin/products/${p.slug}/edit`}>
                                                            <Button
                                                                type="button"
                                                                size="icon"
                                                                variant="outline"
                                                                title="Edit Product"
                                                            >
                                                                <Pencil />
                                                            </Button>
                                                        </Link>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="destructive"
                                                            title="Delete Product"
                                                            onClick={() => {
                                                                setDeletingProduct(p);
                                                                setDeleteOpen(true);
                                                            }}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination pagination={products} />
                </Card>
            </div>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Product"
                itemName={deletingProduct?.name}
                description="This will archive the product."
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
