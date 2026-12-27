import type {
  ActionItem,
  ActionPriority,
  ActionStatus,
  CurrencyCode,
  GearInputs,
  GearKey,
  GearSnapshot,
  ProductSku,
  ProductStatus,
  StoreConfig,
} from '../types';
import { computeGearScoreFromInputs } from './optimizer';
import {
  buildSampleActions,
  buildSampleProducts,
  buildSampleSnapshots,
  buildSampleStores,
  DEFAULT_GEAR_INPUTS,
  DEMO_STORE_ID,
} from './sampleData';
import {
  clamp,
  MAX_CATEGORY_LENGTH,
  MAX_RATIONALE_LENGTH,
  MAX_SNAPSHOT_LABEL_LENGTH,
  MAX_STORE_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  sanitizeGearInputs,
  sanitizeId,
  sanitizeSku,
  sanitizeString,
} from './validation';

const STORAGE_KEY = 'ecom_manager_workspace_v1';

const VALID_CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
const VALID_GEARS: GearKey[] = ['listing', 'pricing', 'inventory', 'ads'];
const VALID_PRIORITIES: ActionPriority[] = ['high', 'medium', 'low'];
const VALID_ACTION_STATUSES: ActionStatus[] = ['open', 'applied', 'dismissed'];
const VALID_PRODUCT_STATUSES: ProductStatus[] = ['active', 'low_stock', 'paused'];

export interface WorkspaceData {
  version: 1;
  exportedAt: string;
  activeStoreId: string;
  stores: StoreConfig[];
  products: ProductSku[];
  actions: ActionItem[];
  snapshots: GearSnapshot[];
}

export function buildDefaultWorkspace(): WorkspaceData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    activeStoreId: DEMO_STORE_ID,
    stores: buildSampleStores('local'),
    products: buildSampleProducts('local'),
    actions: buildSampleActions('local'),
    snapshots: buildSampleSnapshots('local'),
  };
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function sanitizeStore(raw: unknown): StoreConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = sanitizeId(typeof r.id === 'string' ? r.id : `store-${Date.now()}`, 80);
  const storeName = sanitizeString(
    typeof r.storeName === 'string' && r.storeName.trim() ? r.storeName : 'My Store',
    MAX_STORE_NAME_LENGTH
  );
  const currency = VALID_CURRENCIES.includes(r.currency as CurrencyCode)
    ? (r.currency as CurrencyCode)
    : 'USD';
  const mergedGearInputs: GearInputs = {
    ...DEFAULT_GEAR_INPUTS,
    ...(r.gearInputs && typeof r.gearInputs === 'object'
      ? (r.gearInputs as Partial<GearInputs>)
      : {}),
  };
  const gearInputs = sanitizeGearInputs(mergedGearInputs);
  const monthlyRevenue = clamp(toFiniteNumber(r.monthlyRevenue, 0), 0, 1000000000);
  const targetRevenue = clamp(toFiniteNumber(r.targetRevenue, monthlyRevenue), 0, 1000000000);
  const avgOrderValue = clamp(toFiniteNumber(r.avgOrderValue, 55), 0, 1000000);
  const adSpend = clamp(toFiniteNumber(r.adSpend, 0), 0, 100000000);
  const adRevenue = clamp(toFiniteNumber(r.adRevenue, 0), 0, 1000000000);

  return {
    id,
    ownerId: 'local',
    storeName,
    currency,
    monthlyRevenue,
    targetRevenue,
    conversionRate: clamp(gearInputs.listingConvRate, 0, 100),
    avgOrderValue,
    adSpend,
    adRevenue,
    listingScore: computeGearScoreFromInputs('listing', gearInputs),
    listingOptimum: 100,
    pricingScore: computeGearScoreFromInputs('pricing', gearInputs),
    pricingOptimum: 100,
    inventoryScore: computeGearScoreFromInputs('inventory', gearInputs),
    inventoryOptimum: 100,
    adsScore: computeGearScoreFromInputs('ads', gearInputs),
    adsOptimum: 100,
    gearInputs,
  };
}

function sanitizeProduct(raw: unknown, validStoreIds: Set<string>): ProductSku | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const storeId = typeof r.storeId === 'string' ? sanitizeId(r.storeId, 80) : '';
  if (!storeId || !validStoreIds.has(storeId)) return null;

  const status = VALID_PRODUCT_STATUSES.includes(r.status as ProductStatus)
    ? (r.status as ProductStatus)
    : 'active';

  return {
    id: sanitizeId(typeof r.id === 'string' ? r.id : `sku-${Date.now()}`, 80),
    ownerId: 'local',
    storeId,
    sku: sanitizeSku(typeof r.sku === 'string' ? r.sku : 'SKU-ITEM'),
    title: sanitizeString(typeof r.title === 'string' ? r.title : 'Product', MAX_TITLE_LENGTH),
    category: sanitizeString(
      typeof r.category === 'string' ? r.category : 'General',
      MAX_CATEGORY_LENGTH
    ),
    price: clamp(toFiniteNumber(r.price, 0), 0, 1000000),
    cost: clamp(toFiniteNumber(r.cost, 0), 0, 1000000),
    stockQty: Math.round(clamp(toFiniteNumber(r.stockQty, 0), 0, 10000000)),
    dailySales: clamp(toFiniteNumber(r.dailySales, 0), 0, 100000),
    adSpendMonthly: clamp(toFiniteNumber(r.adSpendMonthly, 0), 0, 10000000),
    adRevenueMonthly: clamp(toFiniteNumber(r.adRevenueMonthly, 0), 0, 100000000),
    listingQuality: Math.round(clamp(toFiniteNumber(r.listingQuality, 70), 0, 100)),
    status,
  };
}

function sanitizeAction(raw: unknown, validStoreIds: Set<string>): ActionItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const storeId = typeof r.storeId === 'string' ? sanitizeId(r.storeId, 80) : '';
  if (!storeId || !validStoreIds.has(storeId)) return null;

  const gear = VALID_GEARS.includes(r.gear as GearKey) ? (r.gear as GearKey) : 'listing';
  const priority = VALID_PRIORITIES.includes(r.priority as ActionPriority)
    ? (r.priority as ActionPriority)
    : 'medium';
  const status = VALID_ACTION_STATUSES.includes(r.status as ActionStatus)
    ? (r.status as ActionStatus)
    : 'open';

  return {
    id: sanitizeId(typeof r.id === 'string' ? r.id : `act-${Date.now()}`, 80),
    ownerId: 'local',
    storeId,
    title: sanitizeString(typeof r.title === 'string' ? r.title : 'Action item', MAX_TITLE_LENGTH),
    gear,
    priority,
    impactPoints: clamp(toFiniteNumber(r.impactPoints, 0), 0, 40),
    estRevenueLift: clamp(toFiniteNumber(r.estRevenueLift, 0), 0, 10000000),
    rationale: sanitizeString(
      typeof r.rationale === 'string' ? r.rationale : '',
      MAX_RATIONALE_LENGTH
    ),
    status,
    suggestionKey:
      typeof r.suggestionKey === 'string'
        ? sanitizeString(r.suggestionKey, 80)
        : undefined,
  };
}

function sanitizeSnapshot(raw: unknown, validStoreIds: Set<string>): GearSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const storeId = typeof r.storeId === 'string' ? sanitizeId(r.storeId, 80) : '';
  if (!storeId || !validStoreIds.has(storeId)) return null;

  return {
    id: sanitizeId(typeof r.id === 'string' ? r.id : `snap-${Date.now()}`, 80),
    ownerId: 'local',
    storeId,
    label: sanitizeString(
      typeof r.label === 'string' ? r.label : 'Check-in',
      MAX_SNAPSHOT_LABEL_LENGTH
    ),
    overallScore: Math.round(clamp(toFiniteNumber(r.overallScore, 0), 0, 100)),
    listingScore: Math.round(clamp(toFiniteNumber(r.listingScore, 0), 0, 100)),
    listingOptimum: Math.round(clamp(toFiniteNumber(r.listingOptimum, 100), 1, 100)),
    pricingScore: Math.round(clamp(toFiniteNumber(r.pricingScore, 0), 0, 100)),
    pricingOptimum: Math.round(clamp(toFiniteNumber(r.pricingOptimum, 100), 1, 100)),
    inventoryScore: Math.round(clamp(toFiniteNumber(r.inventoryScore, 0), 0, 100)),
    inventoryOptimum: Math.round(clamp(toFiniteNumber(r.inventoryOptimum, 100), 1, 100)),
    adsScore: Math.round(clamp(toFiniteNumber(r.adsScore, 0), 0, 100)),
    adsOptimum: Math.round(clamp(toFiniteNumber(r.adsOptimum, 100), 1, 100)),
    monthlyRevenue: clamp(toFiniteNumber(r.monthlyRevenue, 0), 0, 1000000000),
    dateLabel:
      typeof r.dateLabel === 'string' && r.dateLabel.trim()
        ? sanitizeString(r.dateLabel, 24)
        : undefined,
  };
}

function sanitizeWorkspace(raw: unknown): WorkspaceData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.stores) || r.stores.length === 0) return null;

  const stores: StoreConfig[] = [];
  const seenStoreIds = new Set<string>();
  for (const item of r.stores.slice(0, 50)) {
    const clean = sanitizeStore(item);
    if (clean && !seenStoreIds.has(clean.id)) {
      seenStoreIds.add(clean.id);
      stores.push(clean);
    }
  }
  if (stores.length === 0) return null;

  const activeStoreId =
    typeof r.activeStoreId === 'string' && seenStoreIds.has(r.activeStoreId)
      ? r.activeStoreId
      : stores[0].id;

  const products: ProductSku[] = Array.isArray(r.products)
    ? r.products
        .slice(0, 500)
        .map((p) => sanitizeProduct(p, seenStoreIds))
        .filter((p): p is ProductSku => p !== null)
    : [];

  const actions: ActionItem[] = Array.isArray(r.actions)
    ? r.actions
        .slice(0, 500)
        .map((a) => sanitizeAction(a, seenStoreIds))
        .filter((a): a is ActionItem => a !== null)
    : [];

  const snapshots: GearSnapshot[] = Array.isArray(r.snapshots)
    ? r.snapshots
        .slice(0, 500)
        .map((s) => sanitizeSnapshot(s, seenStoreIds))
        .filter((s): s is GearSnapshot => s !== null)
    : [];

  return {
    version: 1,
    exportedAt:
      typeof r.exportedAt === 'string' ? r.exportedAt : new Date().toISOString(),
    activeStoreId,
    stores,
    products,
    actions,
    snapshots,
  };
}

export function loadWorkspaceFromStorage(): WorkspaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultWorkspace();
    const parsed = JSON.parse(raw);
    return sanitizeWorkspace(parsed) || buildDefaultWorkspace();
  } catch {
    return buildDefaultWorkspace();
  }
}

export function saveWorkspaceToStorage(
  data: Omit<WorkspaceData, 'version' | 'exportedAt'>
): boolean {
  try {
    const payload: WorkspaceData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...data,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function exportWorkspaceBackup(
  data: Omit<WorkspaceData, 'version' | 'exportedAt'>
): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `ecom-manager-backup-${dateStamp}.json`;
  const payload: WorkspaceData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

export function parseImportedBackup(
  rawText: string
): { ok: true; data: WorkspaceData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText);
    const clean = sanitizeWorkspace(parsed);
    if (!clean) {
      return {
        ok: false,
        error: 'This file is not a valid Ecom Manager backup.',
      };
    }
    return { ok: true, data: clean };
  } catch {
    return {
      ok: false,
      error: 'Could not read that file. Please choose a valid JSON backup.',
    };
  }
}
