import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { ProductForm, expandVariantsForSubmit, type DynamicAttributeOption, type ProductFormData } from '@/components/admin/ProductForm';

interface ProductCreateProps {
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    attributes?: DynamicAttributeOption[];
    defaultLowStockThreshold: number;
}

export default function ProductCreate({
    categories,
    brands,
    attributes = [],
    defaultLowStockThreshold,
}: ProductCreateProps) {
    const { data, setData, post, transform, processing, errors } = useForm<ProductFormData>({
        name: '',
        sku: '',
        barcode: '',
        product_type: 'single',
        category_id: categories[0]?.id ? String(categories[0].id) : '',
        brand_id: brands[0]?.id ? String(brands[0].id) : '',
        status: 'active',
        price: '',
        discount_type: 'none',
        discount_value: '',
        sale_price: '',
        cost_price: '',
        quantity: '10',
        low_stock_threshold: String(defaultLowStockThreshold),
        is_featured: false,
        is_trending: false,
        is_preorder: false,
        preorder_price: '',
        preorder_limit: '',
        preorder_release_date: '',
        preorder_note: '',
        short_description: '',
        description: '',
        specifications: [],
        image_url: '',
        image_file: null,
        video_url: '',
        video_file: null,
        gallery_urls: [],
        gallery_files: [],
        meta_title: '',
        meta_description: '',
        variants: [],
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            variants:
                formData.product_type === 'variable'
                    ? expandVariantsForSubmit(formData.variants, formData.sku)
                    : [],
        }));
        post('/admin/products', { forceFormData: true });
    };

    return (
        <AdminLayout
            title="Create Product"
            subtitle="Add a single or multi-variant product with discount, pre-order, media, and stock tracking"
        >
            <ProductForm
                mode="create"
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onSubmit={handleSubmit}
                categories={categories}
                brands={brands}
                attributes={attributes}
                defaultLowStockThreshold={defaultLowStockThreshold}
            />
        </AdminLayout>
    );
}
