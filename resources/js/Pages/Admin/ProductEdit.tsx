import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { ProductForm, expandVariantsForSubmit, type DiscountType, type DynamicAttributeOption, type ProductFormData } from '@/components/admin/ProductForm';

interface ExistingImage {
    id: number;
    url: string;
    media_type: 'image' | 'video';
    is_primary: boolean;
}

interface ExistingVariant {
    id: number;
    name: string;
    sku: string;
    barcode?: string | null;
    price: number | string;
    sale_price: number | string | null;
    cost_price: number | string;
    attributes?: Record<string, string> | null;
    is_active: boolean;
    is_preorder: boolean;
    preorder_limit: number | null;
    inventory?: {
        quantity: number;
        low_stock_threshold: number;
    } | null;
}

interface ExistingProduct {
    id: number;
    name: string;
    slug: string;
    sku: string;
    barcode?: string | null;
    product_type: 'single' | 'variable';
    category_id: number | null;
    brand_id: number | null;
    status: 'active' | 'draft' | 'inactive';
    price: number | string;
    sale_price: number | string | null;
    cost_price: number | string;
    is_featured: boolean;
    is_trending: boolean;
    is_preorder: boolean;
    preorder_price: number | string | null;
    preorder_limit: number | null;
    preorder_release_date: string | null;
    preorder_note: string | null;
    short_description: string | null;
    description: string | null;
    specifications: Record<string, string> | null;
    meta_title: string | null;
    meta_description: string | null;
    images?: ExistingImage[];
    variants?: ExistingVariant[];
    inventory?: {
        quantity: number;
        low_stock_threshold: number;
    } | null;
}

interface ProductEditProps {
    product: ExistingProduct;
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    attributes?: DynamicAttributeOption[];
    defaultLowStockThreshold: number;
}

function deriveDiscount(priceVal: number | string, saleVal: number | string | null): {
    discount_type: DiscountType;
    discount_value: string;
} {
    const p = Number(priceVal) || 0;
    const s = Number(saleVal) || 0;
    if (p > 0 && s > 0 && s < p) {
        return {
            discount_type: 'fixed',
            discount_value: (p - s).toFixed(2),
        };
    }
    return { discount_type: 'none', discount_value: '' };
}

export default function ProductEdit({
    product,
    categories,
    brands,
    attributes = [],
    defaultLowStockThreshold,
}: ProductEditProps) {
    const primaryImage =
        product.images?.find((img) => img.media_type === 'image' && img.is_primary)?.url ??
        product.images?.find((img) => img.media_type === 'image')?.url ??
        '';
    const videoUrl = product.images?.find((img) => img.media_type === 'video')?.url ?? '';
    const galleryUrls =
        product.images
            ?.filter((img) => img.media_type === 'image' && img.url !== primaryImage)
            .map((img) => img.url) ?? [];

    const specsArray = product.specifications
        ? Object.entries(product.specifications).map(([key, value]) => ({ key, value: String(value) }))
        : [];

    const baseDiscount = deriveDiscount(product.price, product.sale_price);

    const { data, setData, post, transform, processing, errors } = useForm<ProductFormData>({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode ?? '',
        product_type: product.product_type ?? 'single',
        category_id: product.category_id ? String(product.category_id) : '',
        brand_id: product.brand_id ? String(product.brand_id) : '',
        status: product.status ?? 'active',
        price: String(product.price ?? ''),
        discount_type: baseDiscount.discount_type,
        discount_value: baseDiscount.discount_value,
        sale_price: product.sale_price ? String(product.sale_price) : '',
        cost_price: String(product.cost_price ?? '0'),
        quantity: String(product.inventory?.quantity ?? '0'),
        low_stock_threshold: String(product.inventory?.low_stock_threshold ?? defaultLowStockThreshold),
        is_featured: Boolean(product.is_featured),
        is_trending: Boolean(product.is_trending),
        is_preorder: Boolean(product.is_preorder),
        preorder_price: product.preorder_price ? String(product.preorder_price) : '',
        preorder_limit: product.preorder_limit ? String(product.preorder_limit) : '',
        preorder_release_date: product.preorder_release_date ? product.preorder_release_date.slice(0, 10) : '',
        preorder_note: product.preorder_note ?? '',
        short_description: product.short_description ?? '',
        description: product.description ?? '',
        specifications: specsArray,
        image_url: primaryImage,
        image_file: null,
        video_url: videoUrl,
        video_file: null,
        gallery_urls: galleryUrls,
        gallery_files: [],
        meta_title: product.meta_title ?? '',
        meta_description: product.meta_description ?? '',
        variants: (product.variants ?? []).map((v) => {
            const vd = deriveDiscount(v.price, v.sale_price);
            const attrRows =
                v.attributes && Object.keys(v.attributes).length > 0
                    ? Object.entries(v.attributes).map(([key, value]) => ({
                          key,
                          values: value ? [String(value)] : [],
                      }))
                    : [{ key: '', values: [] }];

            return {
                id: v.id,
                name: v.name,
                sku: v.sku,
                barcode: v.barcode ?? '',
                price: String(v.price ?? ''),
                discount_type: vd.discount_type,
                discount_value: vd.discount_value,
                sale_price: v.sale_price ? String(v.sale_price) : '',
                cost_price: String(v.cost_price ?? '0'),
                quantity: String(v.inventory?.quantity ?? '0'),
                low_stock_threshold: String(v.inventory?.low_stock_threshold ?? defaultLowStockThreshold),
                attribute_rows: attrRows,
                attributes: v.attributes ?? {},
                is_active: Boolean(v.is_active),
                is_preorder: Boolean(v.is_preorder),
                preorder_limit: v.preorder_limit ? String(v.preorder_limit) : '',
            };
        }),
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            variants:
                formData.product_type === 'variable'
                    ? expandVariantsForSubmit(formData.variants, formData.sku)
                    : [],
            _method: 'put',
        }));
        post(`/admin/products/${product.slug}`, { forceFormData: true });
    };

    return (
        <AdminLayout
            title={`Edit: ${product.name}`}
            subtitle="Update pricing, discount, dynamic variants, pre-order settings, and product media"
        >
            <ProductForm
                mode="edit"
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onSubmit={handleSubmit}
                categories={categories}
                brands={brands}
                attributes={attributes}
                defaultLowStockThreshold={defaultLowStockThreshold}
                productId={product.id}
                productSlug={product.slug}
            />
        </AdminLayout>
    );
}
