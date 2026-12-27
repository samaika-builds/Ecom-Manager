import type {
  ActionPriority,
  ActionStatus,
  CurrencyCode,
  GearInputKey,
  GearInputs,
  GearKey,
  ProductStatus,
} from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const MAX_ID_LENGTH = 128;
export const MAX_SKU_LENGTH = 40;
export const MAX_STORE_NAME_LENGTH = 80;
export const MAX_TITLE_LENGTH = 120;
export const MAX_CATEGORY_LENGTH = 60;
export const MAX_RATIONALE_LENGTH = 400;
export const MAX_SNAPSHOT_LABEL_LENGTH = 60;

export const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
export const GEARS: GearKey[] = ['listing', 'pricing', 'inventory', 'ads'];
export const PRIORITIES: ActionPriority[] = ['high', 'medium', 'low'];
export const ACTION_STATUSES: ActionStatus[] = ['open', 'applied', 'dismissed'];
export const PRODUCT_STATUSES: ProductStatus[] = ['active', 'low_stock', 'paused'];

export const GEAR_INPUT_BOUNDS: Record<GearInputKey, { min: number; max: number }> = {
  photosPerListing: { min: 0, max: 20 },
  starRating: { min: 0, max: 5 },
  listingConvRate: { min: 0, max: 100 },
  bulletsCompleted: { min: 0, max: 5 },
  netMarginPct: { min: -100, max: 100 },
  buyBoxSharePct: { min: 0, max: 100 },
  priceGapPct: { min: -50, max: 100 },
  discountedSalesPct: { min: 0, max: 100 },
  inStockRatePct: { min: 0, max: 100 },
  daysOfStock: { min: 0, max: 365 },
  lateShipmentPct: { min: 0, max: 100 },
  agingStockPct: { min: 0, max: 100 },
  adRoas: { min: 0, max: 50 },
  adAcosPct: { min: 0, max: 500 },
  adCtrPct: { min: 0, max: 100 },
  adConvRatePct: { min: 0, max: 100 },
};

export const GEAR_INPUT_KEYS = Object.keys(GEAR_INPUT_BOUNDS) as GearInputKey[];

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string, maxLen = MAX_ID_LENGTH): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
  return cleaned || `item-${Date.now()}`;
}

export function sanitizeSku(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SKU_LENGTH);
}

export function sanitizeGearInputs(input: GearInputs): GearInputs {
  const clean = {} as GearInputs;
  for (const key of GEAR_INPUT_KEYS) {
    const b = GEAR_INPUT_BOUNDS[key];
    const num = Number(input[key]);
    const clamped = clamp(Number.isFinite(num) ? num : 0, b.min, b.max);
    // Keep 1 decimal place cleanly for rates/stars
    clean[key] = Math.round(clamped * 10) / 10;
  }
  return clean;
}

export function isValidSkuFormat(sku: string): boolean {
  return sku.length >= 1 && sku.length <= MAX_SKU_LENGTH && ID_PATTERN.test(sku);
}
