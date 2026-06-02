/**
 * WooCommerce REST API Client
 * Server-side only - uses API credentials
 */

import type { WooCommerceProduct, CreateOrderRequest, WooCommerceOrder } from './types/woocommerce';

const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
const CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY;
const CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET;
const FIXED_PREVIEW_BASE_URL = 'https://3d-wearing-configurator.vercel.app';
const ENV_PREVIEW_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || '';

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
 * Resolve a stable public app URL for order preview links.
 */
function resolvePreviewBaseUrl(): string {
  const candidate = String(ENV_PREVIEW_BASE_URL || '').trim();
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      const host = parsed.hostname.toLowerCase();
      // Reject dashboard URLs that are not publicly viewable by customers.
      if (host !== 'vercel.com' && host !== 'www.vercel.com') {
        return `${parsed.protocol}//${parsed.host}`.replace(/\/$/, '');
      }
    } catch {
      // Ignore invalid env URL and use fixed fallback.
    }
  }
  return FIXED_PREVIEW_BASE_URL;
}

/**
 * Format garment configuration for WooCommerce order meta
 */
export function formatGarmentMetaData(
  config: Record<string, unknown>,
): Array<{ key: string; value: string }> {
  const meta: Array<{ key: string; value: string }> = [];

  const measurementLabels: Record<string, string> = {
    bust: 'Bust/Chest',
    waist: 'Waist',
    hips: 'Hips',
    shoulderWidth: 'Shoulder Width',
    sleeveLength: 'Arm Length',
    dressLength: 'Garment Length',
    height: 'Height',
    preferredFit: 'Preferred Fit',
    shoulderToBustPoint: 'Shoulder to Bust Point',
    bustPointToBustPoint: 'Bust Point to Bust Point',
    chest: 'Chest (Full Bust)',
    underbust: 'Underbust',
    shoulderToWaistFront: 'Shoulder to Waist (Front)',
    shoulderToWaistBack: 'Shoulder to Waist (Back)',
    armhole: 'Armhole',
    bicepCircumference: 'Bicep Circumference',
    elbowCircumference: 'Elbow Circumference',
    wristCircumference: 'Wrist Circumference',
    neckCircumference: 'Neck Circumference',
    waistToHip: 'Waist to Hip',
    hipCircumference: 'Hip Circumference',
    thighCircumference: 'Thigh Circumference',
    kneeCircumference: 'Knee Circumference',
    calfCircumference: 'Calf Circumference',
    waistToFloor: 'Waist to Floor',
    notes: 'Measurement Notes',
  };

  const toReadableMeasurementKey = (key: string) =>
    measurementLabels[key] ||
    key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (char) => char.toUpperCase());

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

  const measurements =
    config.measurements && typeof config.measurements === 'object'
      ? (config.measurements as Record<string, unknown>)
      : null;

  if (measurements) {
    const unit = measurements.unit === 'in' ? 'in' : 'cm';
    meta.push({ key: 'Measurement Unit', value: unit === 'in' ? 'Inches (in)' : 'Centimeters (cm)' });

    Object.entries(measurements).forEach(([measurementKey, measurementValue]) => {
      if (measurementValue == null || measurementValue === '' || measurementKey === 'unit') {
        return;
      }

      const shouldAppendUnit =
        typeof measurementValue === 'number' ||
        (typeof measurementValue === 'string' && /^\d+(?:\.\d+)?$/.test(measurementValue));

      const formattedValue = shouldAppendUnit
        ? `${measurementValue} ${unit}`
        : String(measurementValue);

      meta.push({
        key: `Measurement - ${toReadableMeasurementKey(measurementKey)}`,
        value: formattedValue,
      });
    });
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

  // Generate stable 3D preview URL for viewing the design
  const previewConfig = Buffer.from(JSON.stringify(config)).toString('base64');
  const previewBaseUrl = resolvePreviewBaseUrl();
  const previewModel = String(config.model || config.variant || '');
  const previewUrl = `${previewBaseUrl}/preview?config=${encodeURIComponent(previewConfig)}&model=${encodeURIComponent(previewModel)}`;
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
