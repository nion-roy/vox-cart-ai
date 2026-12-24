export interface AuthUser {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    avatar_url?: string | null;
    preferred_language: 'en' | 'bn';
    is_admin: boolean;
    roles: string[];
}

export interface SharedAppConfig {
    name: string;
    currency: string;
    currencySymbol: string;
    voiceDefaultLanguage: string;
    voiceSupportedLanguages: string[];
    ttsEnabled: boolean;
    supportPhone?: string;
    supportWhatsapp?: string;
    supportMessenger?: string;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

export interface PageProps {
    app: SharedAppConfig;
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    cart_count?: number;
    nav_categories?: CategorySummary[];
    nav_brands?: BrandSummary[];
    admin_date_filter?: {
        from: string | null;
        to: string | null;
    } | null;
    [key: string]: unknown;
}

export interface CategorySummary {
    id: number;
    name: string;
    slug: string;
    image_url?: string | null;
    parent_id?: number | null;
    products_count?: number;
}

export interface BrandSummary {
    id: number;
    name: string;
    slug: string;
    logo_url?: string | null;
}

export interface ProductImage {
    id: number;
    url: string;
    media_type?: 'image' | 'video';
    alt_text?: string | null;
    is_primary: boolean;
}

export interface ProductVariant {
    id: number;
    sku: string;
    name: string;
    price: number;
    sale_price: number | null;
    available_stock: number;
    attributes: Record<string, string>;
}

export interface ProductReviewItem {
    id: number;
    rating: number;
    title?: string | null;
    comment: string;
    admin_reply?: string | null;
    replied_at?: string | null;
    is_verified_purchase: boolean;
    author_name: string;
    created_at?: string | null;
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    sku: string;
    short_description?: string | null;
    description?: string | null;
    price: number;
    sale_price: number | null;
    effective_price: number;
    is_featured: boolean;
    is_preorder?: boolean;
    preorder_price?: number | null;
    preorder_release_date?: string | null;
    rating_avg: number;
    reviews_count: number;
    views_count?: number;
    available_stock: number;
    category?: CategorySummary | null;
    brand?: BrandSummary | null;
    primary_image?: string | null;
    images?: ProductImage[];
    variants?: ProductVariant[];
    specifications?: Record<string, string> | null;
    reviews?: ProductReviewItem[];
}

export interface CartItem {
    id: number;
    product_id: number;
    product_variant_id: number | null;
    name: string;
    slug: string;
    variant_name: string | null;
    variant_attributes?: Record<string, string> | null;
    image_url: string | null;
    unit_price: number;
    quantity: number;
    line_total: number;
    available_stock: number;
}

export interface Cart {
    id: number;
    items: CartItem[];
    items_count: number;
    subtotal: number;
    discount_amount: number;
    shipping_charge: number;
    tax_amount: number;
    grand_total: number;
    coupon_code: string | null;
}

export interface UserAddress {
    id: number;
    label: string;
    recipient_name: string;
    phone: string;
    address_line_1: string;
    address_line_2: string | null;
    area: string | null;
    city: string;
    district: string | null;
    postal_code: string | null;
    country: string;
    is_default_shipping: boolean;
    is_default_billing: boolean;
}

export interface OrderItem {
    id: number;
    product_id?: number | null;
    product_name: string;
    sku?: string | null;
    variant_name: string | null;
    unit_price: number;
    quantity: number;
    line_total: number;
}

export interface OrderShipment {
    id?: number;
    courier_name: string;
    tracking_number: string | null;
    status: string;
    shipped_at?: string | null;
    delivered_at?: string | null;
}

export interface OrderStatusHistory {
    id: number;
    from_status?: string | null;
    to_status: string;
    note?: string | null;
    created_at: string;
}

export interface Order {
    id: number;
    order_number: string;
    customer_name: string;
    customer_email?: string | null;
    customer_phone?: string | null;
    status: string;
    payment_status: string;
    payment_method: string;
    subtotal: number;
    discount_amount: number;
    shipping_charge: number;
    tax_amount?: number;
    grand_total: number;
    created_at: string;
    items?: OrderItem[];
    shipment?: OrderShipment | null;
    status_histories?: OrderStatusHistory[];
}

export interface PaginatedData<T> {
    data: T[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
}
