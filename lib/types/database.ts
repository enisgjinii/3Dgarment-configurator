// Database types for pricing and customization features

export interface ModelSettings {
  id: string;
  model_id: string;
  model_name: string;
  category: string;
  is_enabled: boolean;
  is_trashed: boolean;
  base_price: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface PocketOption {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SizeOption {
  id: string;
  name: string;
  display_order: number;
  price_modifier: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DesignPattern {
  id: string;
  name: string;
  category: string;
  texture_url: string;
  thumbnail_url: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DesignColor {
  id: string;
  name: string;
  hex: string;
  category: string;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ModelCustomizationOptions {
  id: string;
  model_id: string;
  allows_pockets: boolean;
  allows_patterns: boolean;
  allows_custom_colors: boolean;
  allows_sizes: boolean;
  created_at: string;
  updated_at: string;
}

export interface PriceCalculation {
  basePrice: number;
  sizeModifier: number;
  pocketPrice: number;
  patternPrice: number;
  colorPrice: number;
  subtotal: number;
  total: number;
  currency: string;
  breakdown: {
    label: string;
    amount: number;
  }[];
}
