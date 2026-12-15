import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Copy,
    DollarSign,
    FolderTree,
    Image as ImageIcon,
    Layers,
    Package,
    Plus,
    Sparkles,
    Tag,
    Trash2,
    Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ImagePreview } from '@/components/ui/image-preview';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MediaPicker } from '@/components/ui/media-picker';
import { MultiSelect } from '@/components/ui/multi-select';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Textarea } from '@/components/ui/textarea';
import { formatPrice } from '@/lib/utils';

export type DiscountType = 'none' | 'fixed' | 'percentage';

export interface VariantAttributeRow {
    key: string;
    values: string[];
}

export interface VariantFormRow {
    id?: number;
    name: string;
    sku: string;
    barcode: string;
    price: string;
    discount_type: DiscountType;
    discount_value: string;
    sale_price: string;
    cost_price: string;
    quantity: string;
    low_stock_threshold: string;
    attribute_rows: VariantAttributeRow[];
    attributes: Record<string, string>;
    is_active: boolean;
    is_preorder: boolean;
    preorder_limit: string;
}

export interface SpecificationRow {
    key: string;
    value: string;
}

export interface ProductFormData {
    name: string;
    sku: string;
    barcode: string;
    product_type: 'single' | 'variable';
    category_id: string;
    brand_id: string;
    status: 'active' | 'draft' | 'inactive';
    price: string;
    discount_type: DiscountType;
    discount_value: string;
    sale_price: string;
    cost_price: string;
    quantity: string;
    low_stock_threshold: string;
    is_featured: boolean;
    is_trending: boolean;
    is_preorder: boolean;
    preorder_price: string;
    preorder_limit: string;
    preorder_release_date: string;
    preorder_note: string;
    short_description: string;
    description: string;
    specifications: SpecificationRow[];
    image_url: string;
    image_file: File | null;
    video_url: string;
    video_file: File | null;
    gallery_urls: string[];
    gallery_files: File[];
    meta_title: string;
    meta_description: string;
    variants: VariantFormRow[];
}

export interface DynamicAttributeOption {
    name: string;
    values: string[];
}

interface ProductFormProps {
    mode: 'create' | 'edit';
    data: ProductFormData;
    setData: <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    processing: boolean;
    onSubmit: (e: React.FormEvent) => void;
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    attributes?: DynamicAttributeOption[];
    defaultLowStockThreshold: number;
    productId?: number;
    productSlug?: string;
}

export function computeSalePrice(priceStr: string, discountType: DiscountType, discountValStr: string): string {
    const price = parseFloat(priceStr) || 0;
    const val = parseFloat(discountValStr) || 0;
    if (price <= 0 || discountType === 'none' || val <= 0) {
        return '';
    }
    const discounted =
        discountType === 'percentage' ? Math.max(0, price - (price * val) / 100) : Math.max(0, price - val);
    return discounted.toFixed(2);
}

function buildSkuFromName(name: string): string {
    const clean = name
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .trim()
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => w.slice(0, 4))
        .join('-');
    const suffix = Math.floor(100 + Math.random() * 900);
    return clean ? `${clean}-${suffix}` : `PRD-${suffix}`;
}

const STANDARD_VARIANT_ATTRIBUTES = [
    { value: 'Color', label: 'Color' },
    { value: 'Size', label: 'Size' },
    { value: 'Storage', label: 'Storage' },
    { value: 'RAM', label: 'RAM' },
    { value: 'Material', label: 'Material' },
    { value: 'Weight', label: 'Weight' },
    { value: 'Edition', label: 'Edition' },
    { value: 'Capacity', label: 'Capacity' },
    { value: 'Flavor', label: 'Flavor' },
    { value: 'Pack', label: 'Pack' },
    { value: 'Style', label: 'Style' },
];

const ATTRIBUTE_VALUE_PRESETS: Record<string, string[]> = {
    Color: ['Black', 'White', 'Blue', 'Red', 'Green', 'Silver', 'Gold', 'Grey', 'Pink', 'Purple', 'Yellow', 'Orange', 'Brown', 'Navy'],
    Size: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Free Size'],
    Storage: ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB', '2TB'],
    RAM: ['2GB', '4GB', '6GB', '8GB', '12GB', '16GB', '32GB'],
    Weight: ['100g', '250g', '500g', '1 KG', '2 KG', '5 KG', '10 KG', '20 KG', '40 KG', '50 KG'],
    Material: ['Cotton', 'Polyester', 'Leather', 'Metal', 'Plastic', 'Glass', 'Wood', 'Silicone'],
    Pack: ['1 Pack', '2 Pack', '3 Pack', '5 Pack', '6 Pack', '12 Pack'],
    Edition: ['Standard', 'Pro', 'Global', 'Official', 'Limited'],
    Capacity: ['250ml', '500ml', '1L', '2L', '5L'],
    Flavor: ['Original', 'Vanilla', 'Chocolate', 'Strawberry', 'Mango'],
    Style: ['Classic', 'Modern', 'Casual', 'Formal', 'Sport'],
};

export function expandVariantsForSubmit(variants: VariantFormRow[], baseSku: string) {
    const expanded: Array<{
        id?: number;
        name: string;
        sku: string;
        barcode: string;
        price: string;
        sale_price: string;
        cost_price: string;
        quantity: string;
        low_stock_threshold: string;
        attributes: Record<string, string>;
        is_active: boolean;
        is_preorder: boolean;
        preorder_limit: string;
    }> = [];

    variants.forEach((v, vIdx) => {
        const validAttrs = v.attribute_rows.filter((r) => r.key.trim() && r.values.length > 0);

        if (validAttrs.length === 0) {
            const fallbackSku =
                v.sku.trim() || (baseSku ? `${baseSku}-V${vIdx + 1}` : `VAR-${vIdx + 1}`);
            expanded.push({
                id: v.id,
                name: v.name || `Variant ${vIdx + 1}`,
                sku: fallbackSku,
                barcode: v.barcode,
                price: v.price,
                sale_price: v.sale_price,
                cost_price: v.cost_price,
                quantity: v.quantity,
                low_stock_threshold: v.low_stock_threshold,
                attributes: {},
                is_active: v.is_active,
                is_preorder: v.is_preorder,
                preorder_limit: v.preorder_limit,
            });
            return;
        }

        // Cartesian product of selected attribute values
        let combos: Array<Array<{ key: string; value: string }>> = [[]];
        for (const attr of validAttrs) {
            const next: Array<Array<{ key: string; value: string }>> = [];
            for (const combo of combos) {
                for (const val of attr.values) {
                    next.push([...combo, { key: attr.key, value: val }]);
                }
            }
            combos = next;
        }

        combos.forEach((combo, cIdx) => {
            const attrRecord: Record<string, string> = {};
            combo.forEach((item) => {
                attrRecord[item.key] = item.value;
            });
            const name = combo.map((item) => item.value).join(' / ');
            const code = combo
                .map((item) => item.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))
                .join('-');

            const sku =
                combos.length === 1 && v.sku.trim()
                    ? v.sku.trim()
                    : baseSku
                      ? `${baseSku}-${code}`
                      : `VAR-${code}-${expanded.length + 1}`;

            expanded.push({
                id: cIdx === 0 ? v.id : undefined,
                name,
                sku,
                barcode: combos.length === 1 ? v.barcode : '',
                price: v.price,
                sale_price: v.sale_price,
                cost_price: v.cost_price,
                quantity: v.quantity,
                low_stock_threshold: v.low_stock_threshold,
                attributes: attrRecord,
                is_active: v.is_active,
                is_preorder: v.is_preorder,
                preorder_limit: v.preorder_limit,
            });
        });
    });

    return expanded;
}

export function ProductForm({
    mode,
    data,
    setData,
    errors,
    processing,
    onSubmit,
    categories,
    brands,
    attributes = [],
    defaultLowStockThreshold,
    productId,
    productSlug,
}: ProductFormProps) {
    const attributeOptions = useMemo(() => {
        if (attributes.length > 0) {
            return attributes.map((a) => ({ value: a.name, label: a.name }));
        }
        return STANDARD_VARIANT_ATTRIBUTES;
    }, [attributes]);

    const attributeValuesMap = useMemo(() => {
        if (attributes.length > 0) {
            const map: Record<string, string[]> = {};
            attributes.forEach((a) => {
                map[a.name] = a.values;
            });
            return map;
        }
        return ATTRIBUTE_VALUE_PRESETS;
    }, [attributes]);
    const effectiveBaseSelling = useMemo(() => {
        const p = parseFloat(data.price) || 0;
        const sp = parseFloat(data.sale_price) || 0;
        return sp > 0 && sp < p ? sp : p;
    }, [data.price, data.sale_price]);

    const handleBasePriceOrDiscountChange = (
        priceStr: string,
        discountType: DiscountType,
        discountValue: string
    ) => {
        setData('price', priceStr);
        setData('discount_type', discountType);
        setData('discount_value', discountValue);
        setData('sale_price', computeSalePrice(priceStr, discountType, discountValue));
    };

    const addVariant = () => {
        setData('variants', [
            ...data.variants,
            {
                name: `Variant ${data.variants.length + 1}`,
                sku: '',
                barcode: '',
                price: data.price || '0',
                discount_type: data.discount_type,
                discount_value: data.discount_value,
                sale_price: computeSalePrice(data.price || '0', data.discount_type, data.discount_value),
                cost_price: data.cost_price || '0',
                quantity: '10',
                low_stock_threshold: String(defaultLowStockThreshold),
                attribute_rows: [{ key: '', values: [] }],
                attributes: {},
                is_active: true,
                is_preorder: data.is_preorder,
                preorder_limit: '',
            },
        ]);
    };

    const updateVariant = (index: number, patch: Partial<VariantFormRow>) => {
        const next = [...data.variants];
        const updated = { ...next[index], ...patch };

        if (
            patch.price !== undefined ||
            patch.discount_type !== undefined ||
            patch.discount_value !== undefined
        ) {
            updated.sale_price = computeSalePrice(
                updated.price,
                updated.discount_type,
                updated.discount_value
            );
        }

        if (patch.attribute_rows !== undefined) {
            const firstValues = updated.attribute_rows
                .map((r) => r.values[0])
                .filter(Boolean);
            updated.name = firstValues.length > 0 ? firstValues.join(' / ') : `Variant ${index + 1}`;
        }

        next[index] = updated;
        setData('variants', next);
    };

    const removeVariant = (index: number) => {
        setData(
            'variants',
            data.variants.filter((_, idx) => idx !== index)
        );
    };

    const duplicateVariant = (index: number) => {
        const source = data.variants[index];
        const copy: VariantFormRow = {
            ...source,
            id: undefined,
            sku: '',
            barcode: '',
            attribute_rows: source.attribute_rows.map((r) => ({
                key: r.key,
                values: [...r.values],
            })),
            attributes: { ...source.attributes },
        };
        setData('variants', [...data.variants, copy]);
    };

    const addVariantAttribute = (variantIdx: number) => {
        const rows = [...data.variants[variantIdx].attribute_rows, { key: '', values: [] }];
        updateVariant(variantIdx, { attribute_rows: rows });
    };

    const updateVariantAttributeKey = (variantIdx: number, attrIdx: number, key: string) => {
        const rows = [...data.variants[variantIdx].attribute_rows];
        rows[attrIdx] = { key, values: [] };
        updateVariant(variantIdx, { attribute_rows: rows });
    };

    const updateVariantAttributeValues = (variantIdx: number, attrIdx: number, values: string[]) => {
        const rows = [...data.variants[variantIdx].attribute_rows];
        rows[attrIdx] = { ...rows[attrIdx], values };
        updateVariant(variantIdx, { attribute_rows: rows });
    };

    const removeVariantAttribute = (variantIdx: number, attrIdx: number) => {
        const rows = data.variants[variantIdx].attribute_rows.filter((_, idx) => idx !== attrIdx);
        updateVariant(variantIdx, {
            attribute_rows: rows.length > 0 ? rows : [{ key: '', values: [] }],
        });
    };

    const addSpec = () => {
        setData('specifications', [...data.specifications, { key: '', value: '' }]);
    };

    const updateSpec = (index: number, field: 'key' | 'value', val: string) => {
        const next = [...data.specifications];
        next[index] = { ...next[index], [field]: val };
        setData('specifications', next);
    };

    const removeSpec = (index: number) => {
        setData(
            'specifications',
            data.specifications.filter((_, idx) => idx !== index)
        );
    };

    const addGalleryUrl = () => {
        setData('gallery_urls', [...data.gallery_urls, '']);
    };

    const updateGalleryUrl = (index: number, val: string) => {
        const next = [...data.gallery_urls];
        next[index] = val;
        setData('gallery_urls', next);
    };

    const removeGalleryUrl = (index: number) => {
        setData(
            'gallery_urls',
            data.gallery_urls.filter((_, idx) => idx !== index)
        );
    };

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
                {/* Left 2 Columns */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Basic Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Package className="h-4 w-4 text-primary" />
                                Basic Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                    <Label htmlFor="name" required>
                                        Product Name
                                    </Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Samsung Galaxy A35 5G"
                                        error={errors.name}
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="sku" className="block" required>
                                        Base SKU
                                    </Label>
                                    <div className="flex items-start gap-2">
                                        <Input
                                            id="sku"
                                            value={data.sku}
                                            onChange={(e) => setData('sku', e.target.value)}
                                            placeholder="e.g. SAM-A35-5G"
                                            error={errors.sku}
                                            required
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setData('sku', buildSkuFromName(data.name))}
                                            title="Auto-generate SKU from product name"
                                        >
                                            <Wand2 />
                                            Auto
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="block" required>Product Type</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button
                                            type="button"
                                            variant={data.product_type === 'single' ? 'default' : 'outline'}
                                            onClick={() => setData('product_type', 'single')}
                                        >
                                            Single Product
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={data.product_type === 'variable' ? 'default' : 'outline'}
                                            onClick={() => {
                                                setData('product_type', 'variable');
                                                if (data.variants.length === 0) {
                                                    addVariant();
                                                }
                                            }}
                                        >
                                            Multiple Variants
                                        </Button>
                                    </div>
                                </div>

                                {data.product_type === 'single' && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label htmlFor="barcode" className="block">
                                            Product Barcode
                                        </Label>
                                        <div className="flex items-start gap-2">
                                            <Input
                                                id="barcode"
                                                value={data.barcode}
                                                onChange={(e) => setData('barcode', e.target.value)}
                                                placeholder="Will be auto-generated if left blank"
                                                error={errors.barcode}
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setData(
                                                        'barcode',
                                                        String(Math.floor(100000000000 + Math.random() * 900000000000))
                                                    )
                                                }
                                                title="Generate 12-digit barcode"
                                            >
                                                <Wand2 />
                                                Auto
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <Label>Category</Label>
                                    <div className="mt-1">
                                        <SearchableSelect
                                            leftIcon={FolderTree}
                                            value={data.category_id}
                                            onChange={(val) => setData('category_id', val)}
                                            placeholder="Select Category"
                                            allowClear
                                            options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label>Brand</Label>
                                    <div className="mt-1">
                                        <SearchableSelect
                                            leftIcon={Tag}
                                            value={data.brand_id}
                                            onChange={(val) => setData('brand_id', val)}
                                            placeholder="Select Brand"
                                            allowClear
                                            options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="short_description">Short Description</Label>
                                <Input
                                    id="short_description"
                                    value={data.short_description}
                                    onChange={(e) => setData('short_description', e.target.value)}
                                    placeholder="Brief highlight shown on product cards"
                                    error={errors.short_description}
                                />
                            </div>

                            <div>
                                <Label htmlFor="description">Full Description</Label>
                                <div className="mt-1">
                                    <RichTextEditor
                                        value={data.description}
                                        onChange={(html) => setData('description', html)}
                                        placeholder="Detailed product features, warranty, and usage notes..."
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Pricing, Discount & Stock (Only for Single Product) */}
                    {data.product_type === 'single' && (
                        <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <DollarSign className="h-4 w-4 text-emerald-600" />
                                Pricing, Discount &amp; Stock
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <Label htmlFor="cost_price" required>
                                        Cost / Purchase Price
                                    </Label>
                                    <Input
                                        id="cost_price"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={data.cost_price}
                                        onChange={(e) => setData('cost_price', e.target.value)}
                                        placeholder="0.00"
                                        error={errors.cost_price}
                                        required
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="price" required>
                                        Regular Selling Price
                                    </Label>
                                    <Input
                                        id="price"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={data.price}
                                        onChange={(e) =>
                                            handleBasePriceOrDiscountChange(
                                                e.target.value,
                                                data.discount_type,
                                                data.discount_value
                                            )
                                        }
                                        placeholder="0.00"
                                        error={errors.price}
                                        required
                                    />
                                </div>
                            </div>

                            {/* Discount Type (None / Fixed / Percentage) */}
                            <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label className="block">Discount Type</Label>
                                    <SearchableSelect
                                        value={data.discount_type}
                                        onChange={(val) =>
                                            handleBasePriceOrDiscountChange(
                                                data.price,
                                                (val || 'none') as DiscountType,
                                                val === 'none' ? '' : data.discount_value
                                            )
                                        }
                                        placeholder="Discount Type"
                                        options={[
                                            { value: 'none', label: 'No Discount' },
                                            { value: 'fixed', label: 'Fixed Amount (৳)' },
                                            { value: 'percentage', label: 'Percentage (%)' },
                                        ]}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="block">
                                        {data.discount_type === 'percentage' ? 'Discount (%)' : 'Discount Amount'}
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max={data.discount_type === 'percentage' ? '100' : undefined}
                                        value={data.discount_value}
                                        onChange={(e) =>
                                            handleBasePriceOrDiscountChange(
                                                data.price,
                                                data.discount_type,
                                                e.target.value
                                            )
                                        }
                                        placeholder={data.discount_type === 'percentage' ? 'e.g. 10' : 'e.g. 200'}
                                        disabled={data.discount_type === 'none'}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="block">Final Selling Price</Label>
                                    <div className="flex h-10 items-center rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm font-bold text-slate-900">
                                        {formatPrice(effectiveBaseSelling)}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {mode === 'create' ? (
                                    <div>
                                        <Label htmlFor="quantity" required>
                                            Initial Stock Quantity
                                        </Label>
                                        <Input
                                            id="quantity"
                                            type="number"
                                            min="0"
                                            value={data.quantity}
                                            onChange={(e) => setData('quantity', e.target.value)}
                                            error={errors.quantity}
                                            required
                                        />
                                    </div>
                                ) : (
                                    <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                                        <span>
                                            Stock adjustments are tracked on{' '}
                                            <Link
                                                href={`/admin/products/${productSlug ?? productId}`}
                                                className="font-semibold text-primary underline"
                                            >
                                                Product Details
                                            </Link>{' '}
                                            to preserve the profit/loss audit ledger.
                                        </span>
                                    </div>
                                )}
                                <div>
                                    <Label htmlFor="low_stock_threshold">Low Stock Alert Threshold</Label>
                                    <Input
                                        id="low_stock_threshold"
                                        type="number"
                                        min="0"
                                        value={data.low_stock_threshold}
                                        onChange={(e) => setData('low_stock_threshold', e.target.value)}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    )}

                    {/* Product Variants Builder */}
                    {data.product_type === 'variable' && (
                        <Card>
                            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Layers className="h-4 w-4 text-indigo-600" />
                                    Product Variants ({data.variants.length})
                                </CardTitle>
                                <Button type="button" size="sm" variant="outline" onClick={addVariant}>
                                    <Plus />
                                    Add Variant
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {errors.variants && (
                                    <p className="text-xs font-medium text-red-600">{errors.variants}</p>
                                )}
                                {data.variants.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
                                        No variants added yet. Click &quot;Add Variant&quot; to create options.
                                    </div>
                                ) : (
                                    data.variants.map((variant, idx) => (
                                        <div
                                            key={variant.id ?? `new-${idx}`}
                                            className="space-y-4 border-b border-slate-200 pb-6 last:border-b-0 last:pb-0"
                                        >
                                            {/* Header: Variant N + Duplicate + Remove */}
                                            <div className="flex items-center justify-between gap-2">
                                                <h4 className="text-sm font-bold text-slate-800">
                                                    Variant {idx + 1}
                                                </h4>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => duplicateVariant(idx)}
                                                        title="Duplicate this variant"
                                                    >
                                                        <Copy />
                                                        Copy
                                                    </Button>
                                                    {data.variants.length > 1 && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() => removeVariant(idx)}
                                                        >
                                                            Remove
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Variant SKU & Barcode */}
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <Label className="block">Variant SKU</Label>
                                                    <Input
                                                        value={variant.sku}
                                                        onChange={(e) =>
                                                            updateVariant(idx, { sku: e.target.value })
                                                        }
                                                        placeholder="Will be auto-generated"
                                                        error={errors[`variants.${idx}.sku`]}
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="block">Barcode</Label>
                                                    <Input
                                                        value={variant.barcode}
                                                        onChange={(e) =>
                                                            updateVariant(idx, { barcode: e.target.value })
                                                        }
                                                        placeholder="Will be auto-generated"
                                                        error={errors[`variants.${idx}.barcode`]}
                                                    />
                                                </div>
                                            </div>

                                            {/* Product Attributes */}
                                            <div className="space-y-2.5">
                                                <Label className="block text-xs font-semibold text-slate-700">
                                                    Product Attributes
                                                </Label>
                                                {variant.attribute_rows.map((attr, attrIdx) => {
                                                    const usedKeys = variant.attribute_rows
                                                        .filter((_, i) => i !== attrIdx)
                                                        .map((r) => r.key);
                                                    const availableOptions = attributeOptions.filter(
                                                        (opt) => !usedKeys.includes(opt.value)
                                                    );
                                                    const presets = (attributeValuesMap[attr.key] ?? []).map(
                                                        (p) => ({ value: p, label: p })
                                                    );

                                                    return (
                                                        <div
                                                            key={attrIdx}
                                                            className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                                                        >
                                                            <div className="space-y-1.5">
                                                                <Label className="block text-xs text-slate-500">
                                                                    Attribute Name
                                                                </Label>
                                                                <SearchableSelect
                                                                    value={attr.key}
                                                                    onChange={(val) =>
                                                                        updateVariantAttributeKey(idx, attrIdx, val)
                                                                    }
                                                                    placeholder="Select Attribute"
                                                                    options={availableOptions}
                                                                />
                                                            </div>
                                                            <div className="space-y-1.5">
                                                                <Label className="block text-xs text-slate-500">
                                                                    Attribute Values
                                                                </Label>
                                                                <MultiSelect
                                                                    values={attr.values}
                                                                    onChange={(vals) =>
                                                                        updateVariantAttributeValues(
                                                                            idx,
                                                                            attrIdx,
                                                                            vals
                                                                        )
                                                                    }
                                                                    placeholder={
                                                                        attr.key
                                                                            ? 'Select values...'
                                                                            : 'Select attribute first'
                                                                    }
                                                                    options={presets}
                                                                    disabled={!attr.key}
                                                                />
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="destructive"
                                                                size="icon"
                                                                onClick={() => removeVariantAttribute(idx, attrIdx)}
                                                                title="Remove attribute"
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        </div>
                                                    );
                                                })}

                                                <div>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => addVariantAttribute(idx)}
                                                    >
                                                        <Plus />
                                                        Add Attribute
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Purchase Price, Selling Price, Discount */}
                                            <div className="grid gap-3 sm:grid-cols-4">
                                                <div className="space-y-1.5">
                                                    <Label className="block" required>Purchase Price</Label>
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={variant.cost_price}
                                                        onChange={(e) =>
                                                            updateVariant(idx, { cost_price: e.target.value })
                                                        }
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="block" required>Selling Price</Label>
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={variant.price}
                                                        onChange={(e) =>
                                                            updateVariant(idx, { price: e.target.value })
                                                        }
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="block">Discount Type</Label>
                                                    <SearchableSelect
                                                        value={variant.discount_type}
                                                        onChange={(val) =>
                                                            updateVariant(idx, {
                                                                discount_type: (val || 'none') as DiscountType,
                                                                discount_value:
                                                                    val === 'none' ? '' : variant.discount_value,
                                                            })
                                                        }
                                                        options={[
                                                            { value: 'none', label: 'None' },
                                                            { value: 'fixed', label: 'Fixed (৳)' },
                                                            { value: 'percentage', label: 'Percent (%)' },
                                                        ]}
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="block">Discount Value</Label>
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max={variant.discount_type === 'percentage' ? '100' : undefined}
                                                        value={variant.discount_value}
                                                        onChange={(e) =>
                                                            updateVariant(idx, { discount_value: e.target.value })
                                                        }
                                                        placeholder="0"
                                                        disabled={variant.discount_type === 'none'}
                                                    />
                                                </div>
                                            </div>

                                            {/* Stock Quantity & Alert Quantity */}
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                {(!variant.id || mode === 'create') && (
                                                    <div className="space-y-1.5">
                                                        <Label className="block" required>Stock Quantity</Label>
                                                        <Input
                                                            type="number"
                                                            min="0"
                                                            value={variant.quantity}
                                                            onChange={(e) =>
                                                                updateVariant(idx, { quantity: e.target.value })
                                                            }
                                                            required
                                                        />
                                                    </div>
                                                )}
                                                <div className="space-y-1.5">
                                                    <Label className="block">Alert Quantity</Label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        value={variant.low_stock_threshold}
                                                        onChange={(e) =>
                                                            updateVariant(idx, {
                                                                low_stock_threshold: e.target.value,
                                                            })
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {/* Status & Pre-Order Checkboxes (Previous Style) */}
                                            <div className="space-y-3 pt-1">
                                                <div className="flex flex-wrap items-center gap-5 text-xs">
                                                    <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                                        <Checkbox
                                                            checked={variant.is_active}
                                                            onCheckedChange={(v) =>
                                                                updateVariant(idx, { is_active: Boolean(v) })
                                                            }
                                                        />
                                                        Active
                                                    </label>
                                                    <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                                        <Checkbox
                                                            checked={variant.is_preorder}
                                                            onCheckedChange={(v) =>
                                                                updateVariant(idx, { is_preorder: Boolean(v) })
                                                            }
                                                        />
                                                        Pre-Order Enabled
                                                    </label>
                                                </div>
                                                {variant.is_preorder && (
                                                    <div className="max-w-xs space-y-1.5">
                                                        <Label className="block text-xs">Pre-Order Limit</Label>
                                                        <Input
                                                            type="number"
                                                            min="1"
                                                            value={variant.preorder_limit}
                                                            onChange={(e) =>
                                                                updateVariant(idx, { preorder_limit: e.target.value })
                                                            }
                                                            placeholder="Unlimited"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Technical Specifications */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-base">Technical Specifications</CardTitle>
                            <Button type="button" size="sm" variant="outline" onClick={addSpec}>
                                <Plus className="h-4 w-4" />
                                Add Spec
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {data.specifications.length === 0 ? (
                                <p className="text-xs text-slate-400">
                                    Optional specs (e.g. Display: 6.6&quot; AMOLED, Warranty: 1 Year).
                                </p>
                            ) : (
                                data.specifications.map((spec, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                        <Input
                                            value={spec.key}
                                            onChange={(e) => updateSpec(idx, 'key', e.target.value)}
                                            placeholder="Attribute"
                                        />
                                        <Input
                                            value={spec.value}
                                            onChange={(e) => updateSpec(idx, 'value', e.target.value)}
                                            placeholder="Value"
                                        />
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="destructive"
                                            onClick={() => removeSpec(idx)}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column (Sticky) */}
                <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
                    {/* Status & Visibility */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Status &amp; Visibility</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label>Publish Status</Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        value={data.status}
                                        onChange={(val) =>
                                            setData('status', (val || 'active') as 'active' | 'draft' | 'inactive')
                                        }
                                        placeholder="Select Status"
                                        options={[
                                            { value: 'active', label: 'Active (Visible)' },
                                            { value: 'draft', label: 'Draft' },
                                            { value: 'inactive', label: 'Inactive (Hidden)' },
                                        ]}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2.5 pt-1 text-sm">
                                <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                    <Checkbox
                                        checked={data.is_featured}
                                        onCheckedChange={(v) => setData('is_featured', Boolean(v))}
                                    />
                                    Featured Product
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                    <Checkbox
                                        checked={data.is_trending}
                                        onCheckedChange={(v) => setData('is_trending', Boolean(v))}
                                    />
                                    Trending Product
                                </label>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Pre-Order Configuration */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Calendar className="h-4 w-4 text-amber-600" />
                                Pre-Order Configuration
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
                                <Checkbox
                                    checked={data.is_preorder}
                                    onCheckedChange={(v) => setData('is_preorder', Boolean(v))}
                                />
                                Enable Pre-Order for this Product
                            </label>
                            {data.is_preorder && (
                                <div className="space-y-3 border-t border-slate-100 pt-3">
                                    <div>
                                        <Label>Pre-Order Price / Deposit</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={data.preorder_price}
                                            onChange={(e) => setData('preorder_price', e.target.value)}
                                            placeholder="Optional special price"
                                        />
                                    </div>
                                    <div>
                                        <Label>Pre-Order Max Limit</Label>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={data.preorder_limit}
                                            onChange={(e) => setData('preorder_limit', e.target.value)}
                                            placeholder="e.g. 50 units"
                                        />
                                    </div>
                                    <div>
                                        <Label>Expected Release Date</Label>
                                        <Input
                                            type="date"
                                            value={data.preorder_release_date}
                                            onChange={(e) => setData('preorder_release_date', e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <Label>Pre-Order Note</Label>
                                        <Input
                                            value={data.preorder_note}
                                            onChange={(e) => setData('preorder_note', e.target.value)}
                                            placeholder="e.g. Ships in 7-10 business days"
                                        />
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Product Media (Upload OR URL for Image & Video) */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ImageIcon className="h-4 w-4 text-sky-600" />
                                Product Media
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <MediaPicker
                                label="Primary Image"
                                accept="image"
                                urlValue={data.image_url}
                                fileValue={data.image_file}
                                onUrlChange={(url) => setData('image_url', url)}
                                onFileChange={(file) => setData('image_file', file)}
                                error={errors.image_file || errors.image_url}
                            />

                            <div className="border-t border-slate-100 pt-3">
                                <MediaPicker
                                    label="Product Video"
                                    accept="video"
                                    urlValue={data.video_url}
                                    fileValue={data.video_file}
                                    onUrlChange={(url) => setData('video_url', url)}
                                    onFileChange={(file) => setData('video_file', file)}
                                    error={errors.video_file || errors.video_url}
                                    placeholder="https://youtube.com/... or .mp4 URL"
                                />
                            </div>

                            {/* Gallery Images */}
                            <div className="space-y-2 border-t border-slate-100 pt-3">
                                <div className="flex items-center justify-between">
                                    <Label>Gallery Images (Upload &amp; URLs)</Label>
                                    <Button type="button" size="sm" variant="outline" onClick={addGalleryUrl}>
                                        <Plus /> Add URL
                                    </Button>
                                </div>
                                <Input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => {
                                        const files = e.target.files ? Array.from(e.target.files) : [];
                                        setData('gallery_files', files);
                                    }}
                                />
                                {data.gallery_files.length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {data.gallery_files.map((file, idx) => (
                                            <ImagePreview
                                                key={`${file.name}-${idx}`}
                                                src={URL.createObjectURL(file)}
                                                alt={file.name}
                                                compact
                                                onRemove={() =>
                                                    setData(
                                                        'gallery_files',
                                                        data.gallery_files.filter((_, i) => i !== idx)
                                                    )
                                                }
                                            />
                                        ))}
                                    </div>
                                )}
                                {data.gallery_urls.map((url, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                        <Input
                                            type="url"
                                            value={url}
                                            onChange={(e) => updateGalleryUrl(idx, e.target.value)}
                                            placeholder="https://..."
                                        />
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="destructive"
                                            onClick={() => removeGalleryUrl(idx)}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* SEO */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Sparkles className="h-4 w-4 text-purple-600" />
                                SEO Metadata
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div>
                                <Label>Meta Title</Label>
                                <Input
                                    value={data.meta_title}
                                    onChange={(e) => setData('meta_title', e.target.value)}
                                    placeholder="SEO title"
                                />
                            </div>
                            <div>
                                <Label>Meta Description</Label>
                                <Textarea
                                    rows={3}
                                    value={data.meta_description}
                                    onChange={(e) => setData('meta_description', e.target.value)}
                                    placeholder="SEO description"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Sticky Floating Footer Action Bar */}
            <Card className="sticky bottom-4 z-20 mx-auto w-fit border-slate-200/90 bg-white/95 shadow-lg backdrop-blur-xs">
                <CardContent className="flex items-center gap-3 p-3">
                    <Link href={mode === 'edit' && (productSlug || productId) ? `/admin/products/${productSlug ?? productId}` : '/admin/products'}>
                        <Button type="button" variant="outline">
                            <ArrowLeft />
                            {mode === 'edit' ? 'Back to Details' : 'All Products'}
                        </Button>
                    </Link>
                    <Button type="submit" loading={processing}>
                        <CheckCircle2 />
                        {processing
                            ? mode === 'create'
                                ? 'Creating...'
                                : 'Saving...'
                            : mode === 'create'
                              ? 'Create Product'
                              : 'Save Changes'}
                    </Button>
                </CardContent>
            </Card>
        </form>
    );
}
