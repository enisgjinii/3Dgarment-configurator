/**
 * WooCommerce REST API Client
 * Server-side only - uses API credentials
 */

import type { WooCommerceProduct, CreateOrderRequest, WooCommerceOrder } from './types/woocommerce';

const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
const CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY;
const CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET;

/**
 * Create authorization header for WooCommerce REST API
 */
function getAuthHeader(): string {
  const credentials = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');
  return `Basic ${credentials}`;
}

/**
 * Check if WooCommerce is configured
 */
export function isWooCommerceConfigured(): boolean {
  return !!(WOOCOMMERCE_URL && CONSUMER_KEY && CONSUMER_SECRET);
}

/**
 * Get WooCommerce API base URL
 */
function getApiUrl(endpoint: string): string {
  if (!WOOCOMMERCE_URL) {
    throw new Error('WOOCOMMERCE_URL environment variable is not set');
  }
  // Remove trailing slash and add /wp-json/wc/v3
  const baseUrl = WOOCOMMERCE_URL.replace(/\/$/, '');
  return `${baseUrl}/wp-json/wc/v3${endpoint}`;
}

/**
 * Make authenticated request to WooCommerce API
 */
async function wooCommerceRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!isWooCommerceConfigured()) {
    throw new Error(
      'WooCommerce is not configured. Please set WOOCOMMERCE_URL, WOOCOMMERCE_CONSUMER_KEY, and WOOCOMMERCE_CONSUMER_SECRET environment variables.',
    );
  }

  const url = getApiUrl(endpoint);

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('WooCommerce API error:', response.status, errorText);
    throw new Error(`WooCommerce API error: ${response.status} - ${errorText}`);
  }

  return response.json();
}

/**
 * Get a product by ID
 */
export async function getProduct(productId: number): Promise<WooCommerceProduct> {
  return wooCommerceRequest<WooCommerceProduct>(`/products/${productId}`);
}

/**
 * Create an order with configured garment
 */
export async function createOrder(orderData: CreateOrderRequest): Promise<WooCommerceOrder> {
  return wooCommerceRequest<WooCommerceOrder>('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
}

/**
 * Get store checkout URL
 */
export function getCheckoutUrl(): string {
  if (!WOOCOMMERCE_URL) {
    return '/checkout';
  }
  return `${WOOCOMMERCE_URL.replace(/\/$/, '')}/checkout`;
}

/**
 * Get store cart URL
 */
export function getCartUrl(): string {
  if (!WOOCOMMERCE_URL) {
    return '/cart';
  }
  return `${WOOCOMMERCE_URL.replace(/\/$/, '')}/cart`;
}

/**
 * Format garment configuration for WooCommerce order meta
 */
export function formatGarmentMetaData(
  config: Record<string, unknown>,
): Array<{ key: string; value: string }> {
  const meta: Array<{ key: string; value: string }> = [];

  if (config.model) {
    meta.push({ key: 'Design Model', value: String(config.model) });
  }

  if (config.variant) {
    meta.push({ key: 'Variant', value: formatModelName(String(config.variant)) });
  }

  const body = config.body as { color?: string; texture?: string } | undefined;
  if (body?.color) {
    meta.push({ key: 'Body Color', value: body.color });
  }
  if (body?.texture) {
    if (body.texture.startsWith('http')) {
      meta.push({ key: 'Custom Pattern URL', value: body.texture });
    }
    meta.push({ key: 'Body Pattern', value: body.texture });
  }

  const sleeves = config.sleeves as { color?: string; texture?: string } | undefined;
  if (sleeves?.color) {
    meta.push({ key: 'Sleeves Color', value: sleeves.color });
  }

  const neckTrim = config.neckTrim as { color?: string } | undefined;
  if (neckTrim?.color) {
    meta.push({ key: 'Neck Trim Color', value: neckTrim.color });
  }

  if (config.size) {
    meta.push({ key: 'Size', value: String(config.size) });
  }

  if (config.pattern) {
    meta.push({ key: 'Pattern', value: String(config.pattern) });
  }

  if (config.pocketOptionName) {
    meta.push({ key: 'Pocket Option', value: String(config.pocketOptionName) });
  } else if (config.pocketOptionId) {
    meta.push({ key: 'Pocket Option', value: String(config.pocketOptionId) });
  } else if (config.addPocket) {
    meta.push({ key: 'Pocket Option', value: 'Included' });
  }

  // Handle explicitly attached custom file (separate from texture)
  if (config.customFileUrl) {
    meta.push({ key: 'Attached Pattern File', value: String(config.customFileUrl) });
    meta.push({ 
      key: 'Applied to Model', 
      value: config.applyCustomFileToModel ? 'Yes' : 'No' 
    });
  }

  if (config.additionalNotes) {
    meta.push({ key: 'Additional Requirements', value: String(config.additionalNotes) });
  }

  // Store full config as JSON for reference
  meta.push({ key: '_garment_config_json', value: JSON.stringify(config) });

  // Generate 3D preview URL for viewing the design
  const previewConfig = Buffer.from(JSON.stringify(config)).toString('base64');
  const previewBaseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL 
    ? `https://${process.env.VERCEL_URL}` 
    : 'http://localhost:3000';
  const previewUrl = `${previewBaseUrl}/preview?config=${encodeURIComponent(previewConfig)}&model=${encodeURIComponent(String(config.model || ''))}`;
  meta.push({ key: '🔗 View 3D Design', value: previewUrl });

  return meta;
}

/**
 * Format model filename to readable name
 */
function formatModelName(filename: string): string {
  // Remove file extension
  let name = filename.replace(/\.(gltf|glb)$/i, '');
  // Replace underscores and dashes with spaces
  name = name.replace(/[_-]/g, ' ');
  // Title case
  return name
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
