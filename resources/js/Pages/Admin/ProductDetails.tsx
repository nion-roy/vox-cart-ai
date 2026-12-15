import React, { useMemo, useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Boxes,
    Calendar,
    Check,
    DollarSign,
    FileText,
    Hash,
    History,
    Layers,
    Package,
    Pencil,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { formatPrice } from '@/lib/utils';

interface InventoryRecord {
    id: number;
    product_id: number;
    product_variant_id: number | null;
    quantity: number;
    reserved_quantity: number;
    sold_quantity: number;
    low_stock_threshold: number;
}

interface VariantRecord {
    id: number;
    name: string;
    sku: string;
    price: number;
    sale_price: number | null;
    cost_price: number;
    attributes?: { color?: string; size?: string } | null;
    is_active: boolean;
    is_preorder: boolean;
    preorder_limit: number | null;
    inventory?: InventoryRecord | null;
}

interface ProductDetailRecord {
    id: number;
    name: string;
    slug: string;
    sku: string;
    product_type: 'single' | 'variable';
    price: number;
    sale_price: number | null;
    cost_price: number;
    status: string;
    is_featured: boolean;
    is_trending: boolean;
    is_preorder: boolean;
    preorder_price: number | null;
    preorder_limit: number | null;
    preorder_release_date: string | null;
    preorder_note: string | null;
    short_description: string | null;
    description: string | null;
    specifications?: Record<string, string> | null;
    category?: { id: number; name: string } | null;
    brand?: { id: number; name: string } | null;
    images?: Array<{ id: number; url: string; media_type: string; is_primary: boolean }>;
    variants: VariantRecord[];
    inventory?: InventoryRecord | null;
}

interface VariantFinancials {
    units_sold: number;
    revenue: number;
    cogs: number;
    returned_units: number;
    returned_amount: number;
    loss_units: number;
    loss_cost: number;
    net_profit: number;
}

interface ProductFinancials {
    units_sold: number;
    revenue: number;
    cogs: number;
    gross_profit: number;
    loss_units: number;
    loss_cost: number;
    net_profit: number;
    profit_margin_percent: number;
    returned_units: number;
    returned_amount: number;
    total_restocked_units: number;
    total_purchase_cost: number;
    total_stock: number;
    available_stock: number;
    reserved_stock: number;
    inventory_cost_value: number;
    inventory_retail_value: number;
    potential_inventory_profit: number;
    by_variant: Record<string, VariantFinancials>;
}

interface StockMovementRow {
    id: number;
    type: string;
    quantity_delta: number;
    quantity_after: number;
    unit_cost: number | null;
    total_cost: number | null;
    reason: string | null;
    created_at: string;
    user?: { id: number; name: string } | null;
    inventory?: {
        id: number;
        variant?: { id: number; name: string; sku: string } | null;
    } | null;
}

interface ProductDetailsProps {
    product: ProductDetailRecord;
    financials: ProductFinancials;
    movements: StockMovementRow[];
}

export default function ProductDetails({ product, financials, movements }: ProductDetailsProps) {
    const [ledgerFilter, setLedgerFilter] = useState<string>('all');

    const inventoryOptions =
        product.product_type === 'variable' && product.variants.length > 0
            ? product.variants
                  .filter((v) => v.inventory)
                  .map((v) => ({
                      id: v.inventory!.id,
                      label: `${v.name} (${v.sku}) — Avail: ${Math.max(
                          0,
                          v.inventory!.quantity - v.inventory!.reserved_quantity
                      )}`,
                      cost: v.cost_price,
                  }))
            : product.inventory
              ? [
                    {
                        id: product.inventory.id,
                        label: `${product.name} (${product.sku}) — Avail: ${Math.max(
                            0,
                            product.inventory.quantity - product.inventory.reserved_quantity
                        )}`,
                        cost: product.cost_price,
                    },
                ]
              : [];

    const { data, setData, post, processing, errors, reset } = useForm({
        inventory_id: inventoryOptions[0]?.id ? String(inventoryOptions[0].id) : '',
        type: 'restock',
        direction: 'in',
        quantity: '1',
        unit_cost: inventoryOptions[0]?.cost ? String(inventoryOptions[0].cost) : String(product.cost_price ?? 0),
        reason: '',
    });

    const handleInventoryChange = (invId: string) => {
        const selected = inventoryOptions.find((o) => String(o.id) === invId);
        setData((prev) => ({
            ...prev,
            inventory_id: invId,
            unit_cost: selected ? String(selected.cost) : prev.unit_cost,
        }));
    };

    const submitAdjustment = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/admin/products/${product.slug}/stock-adjust`, {
            preserveScroll: true,
            onSuccess: () => reset('quantity', 'reason'),
        });
    };

    const filteredMovements = useMemo(() => {
        if (ledgerFilter === 'all') return movements;
        if (ledgerFilter === 'loss_group') return movements.filter((m) => m.type === 'damage' || m.type === 'loss');
        return movements.filter((m) => m.type === ledgerFilter);
    }, [movements, ledgerFilter]);

    const primaryImage =
        product.images?.find((i) => i.media_type === 'image' && i.is_primary)?.url ??
        product.images?.find((i) => i.media_type === 'image')?.url;

    const effectiveSellingPrice = Number(
        product.sale_price && Number(product.sale_price) > 0 ? product.sale_price : product.price
    );
    const unitProfit = effectiveSellingPrice - Number(product.cost_price);

    const totalBreakdownBase = Math.max(
        1,
        financials.cogs + financials.loss_cost + Math.max(0, financials.net_profit)
    );
    const cogsPct = Math.round((financials.cogs / totalBreakdownBase) * 100);
    const lossPct = Math.round((financials.loss_cost / totalBreakdownBase) * 100);
    const profitPct = Math.max(0, 100 - cogsPct - lossPct);

    return (
        <AdminLayout
            title={product.name}
            subtitle={`SKU: ${product.sku} • ${product.category?.name ?? 'Uncategorized'} • ${product.brand?.name ?? 'No Brand'}`}
            headerActions={
                <div className="flex items-center gap-2">
                    <Link href="/admin/products">
                        <Button variant="outline">
                            <ArrowLeft />
                            All Products
                        </Button>
                    </Link>
                    <Link href={`/admin/products/${product.slug}/edit`}>
                        <Button>
                            <Pencil />
                            Edit Product
                        </Button>
                    </Link>
                </div>
            }
        >
            <div className="space-y-6">
                {/* At-a-Glance Profit & Loss KPI Strip */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Realized Revenue</span>
                                <DollarSign className="h-4 w-4 text-sky-600" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatPrice(financials.revenue)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                {financials.units_sold} sold • {financials.returned_units} returned
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Cost of Goods (COGS)</span>
                                <Package className="h-4 w-4 text-slate-500" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatPrice(financials.cogs)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                Gross Profit: {formatPrice(financials.gross_profit)}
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
                                {formatPrice(financials.loss_cost)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                {financials.loss_units} units damaged/lost
                            </div>
                        </CardContent>
                    </Card>

                    <Card
                        className={
                            financials.net_profit >= 0
                                ? 'border-emerald-200 bg-emerald-50/40'
                                : 'border-red-200 bg-red-50/40'
                        }
                    >
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                                <span>Net Profit / Loss</span>
                                {financials.net_profit >= 0 ? (
                                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                                ) : (
                                    <TrendingDown className="h-4 w-4 text-red-600" />
                                )}
                            </div>
                            <div
                                className={`mt-1 text-xl font-bold ${
                                    financials.net_profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                                }`}
                            >
                                {financials.net_profit >= 0 ? '+' : ''}
                                {formatPrice(financials.net_profit)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-600">
                                Margin: {financials.profit_margin_percent.toFixed(1)}%
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between text-xs text-slate-500">
                                <span>Current Stock Value</span>
                                <Boxes className="h-4 w-4 text-indigo-600" />
                            </div>
                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatPrice(financials.inventory_cost_value)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                                {financials.available_stock} avail • Est. +{formatPrice(financials.potential_inventory_profit)}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Product Summary & Quick Stock Adjustment */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-base">Product Summary &amp; Visual P&amp;L</CardTitle>
                            <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant={product.status === 'active' ? 'success' : 'secondary'}>
                                    {product.status}
                                </Badge>
                                <Badge variant="outline">
                                    {product.product_type === 'variable' ? 'Multiple Variants' : 'Single Product'}
                                </Badge>
                                {product.is_preorder && <Badge variant="warning">Pre-Order</Badge>}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="flex flex-col gap-4 sm:flex-row">
                                {primaryImage ? (
                                    <img
                                        src={primaryImage}
                                        alt={product.name}
                                        className="h-32 w-32 shrink-0 rounded-xl border border-slate-200 object-cover"
                                    />
                                ) : (
                                    <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                                        <Package className="h-8 w-8" />
                                    </div>
                                )}
                                <div className="flex-1 space-y-2 text-xs">
                                    <p className="text-sm text-slate-700">
                                        {product.short_description || 'No short description provided.'}
                                    </p>
                                    <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                                        <div className="rounded-lg bg-slate-50 p-2.5">
                                            <div className="text-slate-500">Base Cost</div>
                                            <div className="font-mono text-sm font-semibold text-slate-900">
                                                {formatPrice(product.cost_price)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg bg-slate-50 p-2.5">
                                            <div className="text-slate-500">Selling Price</div>
                                            <div className="font-mono text-sm font-semibold text-slate-900">
                                                {formatPrice(effectiveSellingPrice)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg bg-slate-50 p-2.5">
                                            <div className="text-slate-500">Unit Profit</div>
                                            <div
                                                className={`font-mono text-sm font-semibold ${
                                                    unitProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                                                }`}
                                            >
                                                {unitProfit >= 0 ? '+' : ''}
                                                {formatPrice(unitProfit)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg bg-slate-50 p-2.5">
                                            <div className="text-slate-500">Stock (Avail / Res)</div>
                                            <div className="font-mono text-sm font-semibold text-slate-900">
                                                {financials.available_stock} / {financials.reserved_stock}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Visual Revenue Distribution Bar */}
                            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                                    <span>Revenue Breakdown (COGS vs Loss vs Net Profit)</span>
                                    <span className="font-mono">{formatPrice(financials.revenue)}</span>
                                </div>
                                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
                                    <div
                                        className="bg-slate-500 transition-all"
                                        style={{ width: `${cogsPct}%` }}
                                        title={`COGS: ${formatPrice(financials.cogs)}`}
                                    />
                                    <div
                                        className="bg-red-500 transition-all"
                                        style={{ width: `${lossPct}%` }}
                                        title={`Loss: ${formatPrice(financials.loss_cost)}`}
                                    />
                                    <div
                                        className="bg-emerald-500 transition-all"
                                        style={{ width: `${profitPct}%` }}
                                        title={`Net Profit: ${formatPrice(financials.net_profit)}`}
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                                        COGS ({cogsPct}%)
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                                        Stock Loss ({lossPct}%)
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                        Net Profit ({profitPct}%)
                                    </span>
                                </div>
                            </div>

                            {product.is_preorder && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                                    <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                                        <Calendar className="h-4 w-4" />
                                        Pre-Order Details
                                    </div>
                                    <div className="mt-2 grid gap-2 sm:grid-cols-4">
                                        <div>
                                            <span className="text-slate-500">Pre-Order Price: </span>
                                            <span className="font-semibold text-slate-900">
                                                {product.preorder_price
                                                    ? formatPrice(product.preorder_price)
                                                    : 'Regular Price'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Limit: </span>
                                            <span className="font-semibold text-slate-900">
                                                {product.preorder_limit ?? 'Unlimited'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Release Date: </span>
                                            <span className="font-semibold text-slate-900">
                                                {product.preorder_release_date
                                                    ? product.preorder_release_date.slice(0, 10)
                                                    : 'TBA'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Note: </span>
                                            <span className="font-semibold text-slate-900">
                                                {product.preorder_note || '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {product.specifications && Object.keys(product.specifications).length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Specifications
                                    </h4>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {Object.entries(product.specifications).map(([k, v]) => (
                                            <div
                                                key={k}
                                                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                                            >
                                                <span className="text-slate-500">{k}</span>
                                                <span className="font-semibold text-slate-800">{v}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Quick Stock Adjustment Card */}
                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Boxes className="h-4 w-4 text-primary" />
                                Stock Adjustment
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {inventoryOptions.length === 0 ? (
                                <p className="text-xs text-slate-500">
                                    No inventory record found. Edit the product to initialize stock.
                                </p>
                            ) : (
                                <form onSubmit={submitAdjustment} className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label className="block">Target Stock Item</Label>
                                        <SearchableSelect
                                            leftIcon={Boxes}
                                            value={data.inventory_id}
                                            onChange={handleInventoryChange}
                                            placeholder="Select Stock Item"
                                            options={inventoryOptions.map((opt) => ({
                                                value: String(opt.id),
                                                label: opt.label,
                                            }))}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1.5">
                                            <Label className="block">Movement Type</Label>
                                            <SearchableSelect
                                                value={data.type}
                                                onChange={(val) => setData('type', val || 'restock')}
                                                placeholder="Movement Type"
                                                options={[
                                                    { value: 'restock', label: 'Restock (+)' },
                                                    { value: 'adjustment', label: 'Adjustment (+/-)' },
                                                    { value: 'damage', label: 'Damage Loss (-)' },
                                                    { value: 'loss', label: 'Missing / Loss (-)' },
                                                    { value: 'return', label: 'Customer Return (+)' },
                                                ]}
                                            />
                                        </div>
                                        {data.type === 'adjustment' ? (
                                            <div className="space-y-1.5">
                                                <Label className="block">Direction</Label>
                                                <SearchableSelect
                                                    value={data.direction}
                                                    onChange={(val) => setData('direction', val || 'in')}
                                                    placeholder="Direction"
                                                    options={[
                                                        { value: 'in', label: 'Add (+)' },
                                                        { value: 'out', label: 'Deduct (-)' },
                                                    ]}
                                                />
                                            </div>
                                        ) : (
                                            <div className="space-y-1.5">
                                                <Label className="block">Unit Cost</Label>
                                                <Input
                                                    leftIcon={DollarSign}
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    value={data.unit_cost}
                                                    onChange={(e) => setData('unit_cost', e.target.value)}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <Label required>Quantity</Label>
                                            <div className="flex items-center gap-1">
                                                {[5, 10, 25, 50].map((preset) => (
                                                    <Button
                                                        key={preset}
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() => setData('quantity', String(preset))}
                                                    >
                                                        {preset}
                                                    </Button>
                                                ))}
                                            </div>
                                        </div>
                                        <Input
                                            leftIcon={Hash}
                                            type="number"
                                            min="1"
                                            value={data.quantity}
                                            onChange={(e) => setData('quantity', e.target.value)}
                                            error={errors.quantity}
                                            required
                                        />
                                    </div>

                                    {data.type === 'adjustment' && (
                                        <div className="space-y-1.5">
                                            <Label className="block">Unit Cost</Label>
                                            <Input
                                                leftIcon={DollarSign}
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={data.unit_cost}
                                                onChange={(e) => setData('unit_cost', e.target.value)}
                                            />
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <Label className="block" required>Reason / Note</Label>
                                        <Input
                                            leftIcon={FileText}
                                            value={data.reason}
                                            onChange={(e) => setData('reason', e.target.value)}
                                            placeholder="e.g. New supplier batch / Damaged in transit"
                                            error={errors.reason}
                                            required
                                        />
                                    </div>

                                    <Button type="submit" className="w-full" loading={processing}>
                                        <Check />
                                        Apply Stock Adjustment
                                    </Button>
                                </form>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Variant-Wise Profit & Loss Breakdown */}
                {product.product_type === 'variable' && product.variants.length > 0 && (
                    <Card className="overflow-hidden p-0">
                        <CardHeader className="border-b border-slate-100 bg-white px-5 py-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Layers className="h-4 w-4 text-indigo-600" />
                                Variant-Wise Stock &amp; Profit/Loss Breakdown
                            </CardTitle>
                        </CardHeader>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] border-collapse text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        <th className="px-4 py-3">Variant</th>
                                        <th className="px-4 py-3">SKU</th>
                                        <th className="px-4 py-3 text-right">Cost</th>
                                        <th className="px-4 py-3 text-right">Selling</th>
                                        <th className="px-4 py-3 text-center">Stock (Avail/Res)</th>
                                        <th className="px-4 py-3 text-right">Sold</th>
                                        <th className="px-4 py-3 text-right">Revenue</th>
                                        <th className="px-4 py-3 text-right">Loss Cost</th>
                                        <th className="px-4 py-3 text-right">Net Profit / Loss</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {product.variants.map((v) => {
                                        const inv = v.inventory;
                                        const avail = Math.max(0, (inv?.quantity ?? 0) - (inv?.reserved_quantity ?? 0));
                                        const vf = financials.by_variant[String(v.id)] ?? {
                                            units_sold: 0,
                                            revenue: 0,
                                            cogs: 0,
                                            loss_units: 0,
                                            loss_cost: 0,
                                            net_profit: 0,
                                        };
                                        const selling = Number(
                                            v.sale_price && Number(v.sale_price) > 0 ? v.sale_price : v.price
                                        );

                                        return (
                                            <tr key={v.id} className="hover:bg-slate-50/70">
                                                <td className="px-4 py-3 font-semibold text-slate-900">
                                                    <div>{v.name}</div>
                                                    <div className="mt-0.5 flex items-center gap-1">
                                                        {!v.is_active && <Badge variant="secondary">Inactive</Badge>}
                                                        {v.is_preorder && <Badge variant="warning">Pre-Order</Badge>}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-slate-500">{v.sku}</td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatPrice(v.cost_price)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono font-semibold">
                                                    {formatPrice(selling)}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge
                                                        variant={
                                                            avail <= (inv?.low_stock_threshold ?? 5)
                                                                ? 'destructive'
                                                                : 'success'
                                                        }
                                                    >
                                                        {avail} / {inv?.reserved_quantity ?? 0}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">{vf.units_sold}</td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatPrice(vf.revenue)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-red-600">
                                                    {formatPrice(vf.loss_cost)}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono font-bold ${
                                                        vf.net_profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                                                    }`}
                                                >
                                                    {vf.net_profit >= 0 ? '+' : ''}
                                                    {formatPrice(vf.net_profit)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}

                {/* Stock Movement & Loss Ledger */}
                <Card className="overflow-hidden p-0">
                    <CardHeader className="flex flex-col gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <History className="h-4 w-4 text-slate-600" />
                            Stock Movement &amp; Loss Ledger
                        </CardTitle>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { key: 'all', label: 'All' },
                                { key: 'restock', label: 'Restock' },
                                { key: 'sale', label: 'Sales' },
                                { key: 'loss_group', label: 'Damage / Loss' },
                                { key: 'return', label: 'Returns' },
                                { key: 'adjustment', label: 'Adjustments' },
                            ].map((f) => (
                                <Button
                                    key={f.key}
                                    type="button"
                                    variant={ledgerFilter === f.key ? 'default' : 'outline'}
                                    onClick={() => setLedgerFilter(f.key)}
                                >
                                    {f.label}
                                </Button>
                            ))}
                        </div>
                    </CardHeader>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[750px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Item / Variant</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3 text-right">Qty Change</th>
                                    <th className="px-4 py-3 text-right">Stock After</th>
                                    <th className="px-4 py-3 text-right">Total Cost</th>
                                    <th className="px-4 py-3">Reason</th>
                                    <th className="px-4 py-3">By</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredMovements.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-10 text-center text-slate-400">
                                            No stock movements found for this filter.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredMovements.map((m) => (
                                        <tr key={m.id} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3 text-slate-500">
                                                {new Date(m.created_at).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-800">
                                                {m.inventory?.variant?.name ?? product.name}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        m.type === 'damage' || m.type === 'loss'
                                                            ? 'destructive'
                                                            : m.type === 'restock' || m.type === 'initial'
                                                              ? 'success'
                                                              : 'secondary'
                                                    }
                                                >
                                                    {m.type}
                                                </Badge>
                                            </td>
                                            <td
                                                className={`px-4 py-3 text-right font-mono font-semibold ${
                                                    m.quantity_delta >= 0 ? 'text-emerald-600' : 'text-red-600'
                                                }`}
                                            >
                                                {m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">{m.quantity_after}</td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {m.total_cost !== null ? formatPrice(m.total_cost) : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-slate-600">{m.reason ?? '-'}</td>
                                            <td className="px-4 py-3 text-slate-500">{m.user?.name ?? 'System'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </AdminLayout>
    );
}
