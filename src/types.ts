export type GearKey = 'listing' | 'pricing' | 'inventory' | 'ads';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

export type ActionPriority = 'high' | 'medium' | 'low';
export type ActionStatus = 'open' | 'applied' | 'dismissed';
export type ProductStatus = 'active' | 'low_stock' | 'paused';

/**
 * Concrete e-commerce metrics matching Amazon Seller Central / eBay Seller Hub.
 * Users enter real store figures—no abstract 0–100 guessing.
 */
export type GearInputKey =
  // Listing
  | 'photosPerListing'
  | 'starRating'
  | 'listingConvRate'
  | 'bulletsCompleted'
  // Pricing
  | 'netMarginPct'
  | 'buyBoxSharePct'
  | 'priceGapPct'
  | 'discountedSalesPct'
  // Inventory
  | 'inStockRatePct'
  | 'daysOfStock'
  | 'lateShipmentPct'
  | 'agingStockPct'
  // Ads
  | 'adRoas'
  | 'adAcosPct'
  | 'adCtrPct'
  | 'adConvRatePct';

export type GearInputs = Record<GearInputKey, number>;

export interface StoreConfig {
  id: string;
  ownerId: string;
  storeName: string;
  currency: CurrencyCode;
  monthlyRevenue: number;
  targetRevenue: number;
  conversionRate: number;
  avgOrderValue: number;
  adSpend: number;
  adRevenue: number;
  listingScore: number;
  listingOptimum: number;
  pricingScore: number;
  pricingOptimum: number;
  inventoryScore: number;
  inventoryOptimum: number;
  adsScore: number;
  adsOptimum: number;
  gearInputs: GearInputs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductSku {
  id: string;
  ownerId: string;
  storeId: string;
  sku: string;
  title: string;
  category: string;
  price: number;
  cost: number;
  stockQty: number;
  dailySales: number;
  adSpendMonthly: number;
  adRevenueMonthly: number;
  listingQuality: number;
  status: ProductStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActionItem {
  id: string;
  ownerId: string;
  storeId: string;
  title: string;
  gear: GearKey;
  priority: ActionPriority;
  impactPoints: number;
  estRevenueLift: number;
  rationale: string;
  status: ActionStatus;
  isSuggested?: boolean;
  suggestionKey?: string;
  targetMetricKey?: GearInputKey;
  targetMetricDelta?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GearSnapshot {
  id: string;
  ownerId: string;
  storeId: string;
  label: string;
  overallScore: number;
  listingScore: number;
  listingOptimum: number;
  pricingScore: number;
  pricingOptimum: number;
  inventoryScore: number;
  inventoryOptimum: number;
  adsScore: number;
  adsOptimum: number;
  monthlyRevenue: number;
  createdAt?: unknown;
  dateLabel?: string;
}

export type AppView = 'overview' | 'gears' | 'actions' | 'products' | 'history';
