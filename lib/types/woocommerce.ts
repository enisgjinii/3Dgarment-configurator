/**
 * WooCommerce API Types
 */

export interface WooCommerceCartItem {
    product_id: number;
    quantity: number;
    variation_id?: number;
    variation?: Record<string, string>;
    meta_data?: Array<{
        key: string;
        value: string;
    }>;
}

export interface GarmentCartItemMeta {
    model: string;
    variant: string;
    bodyColor: string | null;
    sleevesColor: string | null;
    neckTrimColor: string | null;
    bodyTexture: string | null;
    sleevesTexture: string | null;
    size: string | null;
    pattern: string | null;
    pocketOption: string | null;
    customPrice: number | null;
    measurements?: Record<string, unknown>;
}

export interface AddToCartRequest {
    productId: number;
    quantity?: number;
    config: GarmentCartItemMeta;
    price: number | null;
}

export interface AddToCartResponse {
    success: boolean;
    message: string;
    cartUrl?: string;
    checkoutUrl?: string;
    error?: string;
}

export interface WooCommerceProduct {
    id: number;
    name: string;
    price: string;
    regular_price: string;
    sale_price: string;
    description: string;
    short_description: string;
    images: Array<{ src: string; alt: string }>;
}

export interface CreateOrderRequest {
    payment_method: string;
    payment_method_title: string;
    set_paid: boolean;
    billing: {
        first_name: string;
        last_name: string;
        email: string;
        phone?: string;
        address_1?: string;
        city?: string;
        state?: string;
        postcode?: string;
        country: string;
    };
    shipping?: {
        first_name: string;
        last_name: string;
        address_1?: string;
        city?: string;
        state?: string;
        postcode?: string;
        country: string;
    };
    line_items: Array<{
        product_id: number;
        quantity: number;
        meta_data?: Array<{ key: string; value: string }>;
        price?: number;
    }>;
    meta_data?: Array<{ key: string; value: string }>;
}

export interface WooCommerceOrder {
    id: number;
    order_key: string;
    status: string;
    total: string;
    checkout_url?: string;
    payment_url?: string;
}
