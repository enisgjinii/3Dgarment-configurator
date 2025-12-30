export interface DesignPattern {
    id: string;
    name: string;
    category: string;
    texture_url: string;
    thumbnail_url: string | null;
    is_active: boolean;
    price: number;
    scale: number;
    created_at: string;
    updated_at: string;
}

export interface DesignColor {
    id: string;
    name: string;
    hex: string;
    category: string;
    is_active: boolean;
    price: number;
    created_at: string;
    updated_at: string;
}

export interface PocketOption {
    id: string;
    name: string;
    price: number;
    is_active: boolean;
    created_at: string;
}

export interface SizeOption {
    id: string;
    name: string;
    price_modifier: number;
    is_active: boolean;
    order: number;
    created_at: string;
}
