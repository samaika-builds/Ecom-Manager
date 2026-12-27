import type {
  ActionItem,
  ActionPriority,
  CurrencyCode,
  GearInputKey,
  GearInputs,
  GearKey,
  ProductSku,
  StoreConfig,
} from '../types';

export type MetricDirection = 'higher' | 'lower';

export interface ConcreteMetricMeta {
  key: GearInputKey;
  label: string;
  shortLabel: string;
  sourceHint: string;
  unit: string;
  unitPosition: 'prefix' | 'suffix';
  step: number;
  min: number;
  max: number;
  target: number;
  /** Value at which health reaches 0% for 'lower' direction metrics. */
  badThreshold?: number;
  direction: MetricDirection;
  benchmarkNote: string;
  actionTitle: (current: number, target: number) => string;
  actionRationale: (current: number, target: number) => string;
  /** Realistic step applied when user clicks "Apply" on a suggestion. */
  applyDelta: number;
  revenueWeight: number;
}

export interface GearDefinition {
  key: GearKey;
  label: string;
  color: string;
  softBg: string;
  summary: string;
  platformSource: string;
  metrics: ConcreteMetricMeta[];
}

export const GEAR_DEFINITIONS: Record<GearKey, GearDefinition> = {
  listing: {
    key: 'listing',
    label: 'Listing',
    color: '#355C70',
    softBg: '#EEF4F7',
    summary: 'How complete, trustworthy, and convincing your product pages are.',
    platformSource: 'Found in Amazon Business Reports / eBay Listing Analytics',
    metrics: [
      {
        key: 'photosPerListing',
        label: 'Photos per Listing',
        shortLabel: 'Photos',
        sourceHint: 'Count of images on your main product page',
        unit: 'photos',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 20,
        target: 7,
        direction: 'higher',
        benchmarkNote: 'Amazon & eBay top sellers use 6–7+ clear angles per listing.',
        actionTitle: (cur, tgt) => `Add ${Math.max(1, Math.round(tgt - cur))} more photos per main listing`,
        actionRationale: (cur, tgt) =>
          `You average ${cur} photos vs the ${tgt}-photo target. Adding scale, detail, and lifestyle shots helps shoppers buy with confidence.`,
        applyDelta: 1,
        revenueWeight: 0.04,
      },
      {
        key: 'starRating',
        label: 'Average Star Rating',
        shortLabel: 'Rating',
        sourceHint: 'Customer review average out of 5.0',
        unit: '★',
        unitPosition: 'suffix',
        step: 0.1,
        min: 0,
        max: 5,
        target: 4.6,
        direction: 'higher',
        benchmarkNote: 'Listings above 4.6 stars win significantly more clicks and checkouts.',
        actionTitle: () => 'Request verified reviews after delivery to lift star rating',
        actionRationale: (cur, tgt) =>
          `Your rating is ${cur.toFixed(1)}★ vs ${tgt.toFixed(1)}★ target. Following up with happy buyers and fixing top complaint reasons raises your score.`,
        applyDelta: 0.1,
        revenueWeight: 0.045,
      },
      {
        key: 'listingConvRate',
        label: 'Conversion Rate',
        shortLabel: 'Conv.',
        sourceHint: 'Unit Session % on Amazon or Conversion Rate on eBay',
        unit: '%',
        unitPosition: 'suffix',
        step: 0.5,
        min: 0,
        max: 100,
        target: 12,
        direction: 'higher',
        benchmarkNote: 'Healthy marketplace conversion is roughly 10–15%.',
        actionTitle: () => 'Improve top-of-page title, main photo, and shipping clarity',
        actionRationale: (cur, tgt) =>
          `Your conversion rate is ${cur}% vs ${tgt}% target. Clearer sizing, shipping times, and main images turn more browsers into orders.`,
        applyDelta: 1.5,
        revenueWeight: 0.06,
      },
      {
        key: 'bulletsCompleted',
        label: 'Key Specs / Bullets Filled',
        shortLabel: 'Specs',
        sourceHint: 'How many of the 5 standard bullet points / item specifics are filled',
        unit: 'of 5',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 5,
        target: 5,
        direction: 'higher',
        benchmarkNote: 'Complete all 5 bullet points / item specifics for search ranking.',
        actionTitle: (cur) => `Fill the remaining ${Math.max(1, Math.round(5 - cur))} bullet points & item specifics`,
        actionRationale: (cur) =>
          `Only ${cur} of 5 key detail slots are filled. Completing material, size, compatibility, and care specs boosts search visibility.`,
        applyDelta: 1,
        revenueWeight: 0.03,
      },
    ],
  },
  pricing: {
    key: 'pricing',
    label: 'Pricing',
    color: '#3B6B4C',
    softBg: '#EEF5F0',
    summary: 'Whether your prices win orders while protecting real take-home profit.',
    platformSource: 'Found in Profit / Fee Reports & Pricing Dashboard',
    metrics: [
      {
        key: 'netMarginPct',
        label: 'Net Profit Margin',
        shortLabel: 'Margin',
        sourceHint: 'Profit left after product cost, shipping, and marketplace fees',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: -100,
        max: 100,
        target: 30,
        direction: 'higher',
        benchmarkNote: '25–35% net margin leaves room for ads and returns.',
        actionTitle: () => 'Review fees and raise price on thin-margin bestsellers',
        actionRationale: (cur, tgt) =>
          `Your net margin is ${cur}% vs ${tgt}% target. Trimming packaging costs or nudging price up 5% improves profit per order.`,
        applyDelta: 3,
        revenueWeight: 0.055,
      },
      {
        key: 'buyBoxSharePct',
        label: 'Buy Box / Top Offer Share',
        shortLabel: 'Buy Box',
        sourceHint: 'Featured Offer % on Amazon (or top search price match on eBay)',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 100,
        target: 90,
        direction: 'higher',
        benchmarkNote: 'Amazon sellers aim for 90%+ Buy Box win rate on key SKUs.',
        actionTitle: () => 'Adjust price or shipping speed to win more Buy Box share',
        actionRationale: (cur, tgt) =>
          `Your Featured Offer share is ${cur}% vs ${tgt}% target. Slightly tighter pricing or faster fulfillment captures lost checkouts.`,
        applyDelta: 5,
        revenueWeight: 0.05,
      },
      {
        key: 'priceGapPct',
        label: 'Price vs Market Average',
        shortLabel: 'vs Market',
        sourceHint: '0% = same as rivals, +8% = 8% pricier, -5% = 5% cheaper',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: -50,
        max: 100,
        target: 0,
        badThreshold: 25,
        direction: 'lower',
        benchmarkNote: 'Staying within 0–3% of direct competitors keeps sales velocity steady.',
        actionTitle: () => 'Bring overpriced items closer to the average competitor price',
        actionRationale: (cur) =>
          `Your average price sits ${cur > 0 ? `+${cur}% above` : `${cur}% relative to`} market average. Aligning prices removes hesitation for comparison shoppers.`,
        applyDelta: -3,
        revenueWeight: 0.04,
      },
      {
        key: 'discountedSalesPct',
        label: 'Orders Sold on Discount',
        shortLabel: 'Discounts',
        sourceHint: 'Share of orders using a coupon, sale price, or promo code',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 100,
        target: 15,
        badThreshold: 60,
        direction: 'lower',
        benchmarkNote: 'Keeping promos under 15% of orders protects brand value and margin.',
        actionTitle: () => 'Cut back flat discounts and replace with bundle offers',
        actionRationale: (cur, tgt) =>
          `${cur}% of orders sell at a discount vs ≤${tgt}% target. Replacing constant sales with multi-packs protects your unit profit.`,
        applyDelta: -5,
        revenueWeight: 0.035,
      },
    ],
  },
  inventory: {
    key: 'inventory',
    label: 'Inventory',
    color: '#B5761E',
    softBg: '#FDF6E8',
    summary: 'Keeping popular items in stock and shipped on time without overbuying.',
    platformSource: 'Found in Amazon Inventory / IPI & eBay Seller Level',
    metrics: [
      {
        key: 'inStockRatePct',
        label: 'In-Stock Rate',
        shortLabel: 'In-Stock',
        sourceHint: 'Percent of your active listings currently available to buy',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 100,
        target: 98,
        direction: 'higher',
        benchmarkNote: 'Top stores stay 98%+ in stock so ads and rankings never stall.',
        actionTitle: () => 'Reorder out-of-stock or nearly empty hero items immediately',
        actionRationale: (cur, tgt) =>
          `Only ${cur}% of active SKUs are comfortably in stock vs ${tgt}% target. Restocking stops lost sales and ranking drops.`,
        applyDelta: 4,
        revenueWeight: 0.065,
      },
      {
        key: 'daysOfStock',
        label: 'Days of Stock Left',
        shortLabel: 'Cover',
        sourceHint: 'Average days current stock will last at your current sales pace',
        unit: 'days',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 365,
        target: 45,
        direction: 'higher',
        benchmarkNote: '30–60 days cover protects against supplier delays.',
        actionTitle: () => 'Increase reorder buffer toward 45 days of stock cover',
        actionRationale: (cur, tgt) =>
          `Your stock covers ${cur} days vs the ${tgt}-day safety target. Ordering slightly earlier prevents surprise stockouts.`,
        applyDelta: 8,
        revenueWeight: 0.045,
      },
      {
        key: 'lateShipmentPct',
        label: 'Late Shipment Rate',
        shortLabel: 'Late Ship',
        sourceHint: 'Orders shipped past the promised handling date',
        unit: '%',
        unitPosition: 'suffix',
        step: 0.2,
        min: 0,
        max: 100,
        target: 2,
        badThreshold: 10,
        direction: 'lower',
        benchmarkNote: 'Amazon & eBay require staying under 2–4% to protect account health.',
        actionTitle: () => 'Adjust handling time or pick-pack cutoff to cut late orders',
        actionRationale: (cur, tgt) =>
          `Late shipments are at ${cur}% vs ≤${tgt}% target. Tightening daily dispatch workflow keeps seller ratings safe.`,
        applyDelta: -0.8,
        revenueWeight: 0.04,
      },
      {
        key: 'agingStockPct',
        label: 'Aging Stock (90+ Days)',
        shortLabel: 'Aging',
        sourceHint: 'Percent of inventory sitting unsold for more than 90 days',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 100,
        target: 10,
        badThreshold: 45,
        direction: 'lower',
        benchmarkNote: 'Keep slow movers under 10% to avoid storage fees and tied-up cash.',
        actionTitle: () => 'Clear slow-moving 90+ day inventory with targeted bundles',
        actionRationale: (cur, tgt) =>
          `${cur}% of stock is aging past 90 days vs ≤${tgt}% target. Clearing slow items frees cash for your bestsellers.`,
        applyDelta: -4,
        revenueWeight: 0.03,
      },
    ],
  },
  ads: {
    key: 'ads',
    label: 'Ads',
    color: '#7A4E61',
    softBg: '#F7EFF3',
    summary: 'How efficiently your paid ads turn ad dollars into profitable orders.',
    platformSource: 'Found in Amazon Ads Console / eBay Promoted Listings',
    metrics: [
      {
        key: 'adRoas',
        label: 'ROAS (Return on Ad Spend)',
        shortLabel: 'ROAS',
        sourceHint: 'Ad Sales divided by Ad Spend (e.g. $400 sales ÷ $100 spend = 4.0x)',
        unit: 'x',
        unitPosition: 'suffix',
        step: 0.1,
        min: 0,
        max: 50,
        target: 4.0,
        direction: 'higher',
        benchmarkNote: 'Typical profitable target is 3.5x–4.5x depending on margin.',
        actionTitle: () => 'Pause low-return ad campaigns and shift budget to winners',
        actionRationale: (cur, tgt) =>
          `Your ROAS is ${cur.toFixed(1)}x vs ${tgt.toFixed(1)}x target. Reallocating spend toward your top-converting SKUs boosts return quickly.`,
        applyDelta: 0.3,
        revenueWeight: 0.06,
      },
      {
        key: 'adAcosPct',
        label: 'ACoS (Ad Cost of Sales)',
        shortLabel: 'ACoS',
        sourceHint: 'Ad Spend divided by Ad Sales (lower is more profitable)',
        unit: '%',
        unitPosition: 'suffix',
        step: 1,
        min: 0,
        max: 500,
        target: 25,
        badThreshold: 60,
        direction: 'lower',
        benchmarkNote: 'Keeping ACoS below your net margin ensures ads make profit.',
        actionTitle: () => 'Add negative keywords to trim wasted clicks and lower ACoS',
        actionRationale: (cur, tgt) =>
          `Your ACoS is ${cur}% vs ≤${tgt}% target. Blocking non-buying search terms cuts wasted ad spend immediately.`,
        applyDelta: -4,
        revenueWeight: 0.055,
      },
      {
        key: 'adCtrPct',
        label: 'Click-Through Rate (CTR)',
        shortLabel: 'CTR',
        sourceHint: 'Percent of shoppers who click your ad after seeing it',
        unit: '%',
        unitPosition: 'suffix',
        step: 0.1,
        min: 0,
        max: 100,
        target: 0.8,
        direction: 'higher',
        benchmarkNote: 'Amazon Sponsored Products typically average 0.5%–0.9% CTR.',
        actionTitle: () => 'Test brighter main photos and sharper ad titles to lift CTR',
        actionRationale: (cur, tgt) =>
          `Your ad CTR is ${cur}% vs ${tgt}% target. Stronger hero thumbnails win more qualified clicks at lower cost.`,
        applyDelta: 0.1,
        revenueWeight: 0.035,
      },
      {
        key: 'adConvRatePct',
        label: 'Ad Conversion Rate',
        shortLabel: 'Ad Conv.',
        sourceHint: 'Percent of ad clicks that turn into an order',
        unit: '%',
        unitPosition: 'suffix',
        step: 0.5,
        min: 0,
        max: 100,
        target: 10,
        direction: 'higher',
        benchmarkNote: 'Around 10% ad conversion means targeting matches buyer intent.',
        actionTitle: () => 'Point ad spend only to well-reviewed, well-priced listings',
        actionRationale: (cur, tgt) =>
          `Your ad conversion is ${cur}% vs ${tgt}% target. Stopping ads on weak listings lifts overall return right away.`,
        applyDelta: 1,
        revenueWeight: 0.045,
      },
    ],
  },
};

export const GEAR_ORDER: GearKey[] = ['listing', 'pricing', 'inventory', 'ads'];

/**
 * Compute an easy-to-understand 0–100% health score for a single concrete metric.
 * - Higher-is-better: current / target (capped at 100%).
 * - Lower-is-better: 100% when <= target, linearly dropping to 0% at badThreshold.
 */
export function scoreConcreteMetric(
  value: number,
  meta: ConcreteMetricMeta
): number {
  if (meta.direction === 'higher') {
    if (meta.target <= 0) return 100;
    const raw = (Math.max(0, value) / meta.target) * 100;
    return Math.round(Math.min(100, Math.max(0, raw)));
  }
  const bad = meta.badThreshold ?? meta.target * 3;
  if (value <= meta.target) return 100;
  if (value >= bad) return 0;
  const ratio = (bad - value) / (bad - meta.target);
  return Math.round(Math.min(100, Math.max(0, ratio * 100)));
}

export function formatMetricValue(value: number, meta: ConcreteMetricMeta): string {
  const formatted =
    meta.step < 1 ? Number(value).toFixed(1) : Math.round(Number(value)).toString();
  if (meta.key === 'priceGapPct' && value > 0) {
    return `+${formatted}%`;
  }
  if (meta.unitPosition === 'prefix') {
    return `${meta.unit}${formatted}`;
  }
  if (meta.unit === '%' || meta.unit === 'x' || meta.unit === '★') {
    return `${formatted}${meta.unit}`;
  }
  return `${formatted} ${meta.unit}`;
}

export function formatMetricTarget(meta: ConcreteMetricMeta): string {
  const formatted =
    meta.step < 1 ? meta.target.toFixed(1) : meta.target.toString();
  const prefix = meta.direction === 'lower' && meta.target > 0 ? '≤' : '';
  if (meta.key === 'priceGapPct') return '≤0%';
  if (meta.unit === '%' || meta.unit === 'x' || meta.unit === '★') {
    return `${prefix}${formatted}${meta.unit}`;
  }
  return `${prefix}${formatted} ${meta.unit}`;
}

export function computeGearScoreFromInputs(
  gear: GearKey,
  inputs: GearInputs
): number {
  const def = GEAR_DEFINITIONS[gear];
  const total = def.metrics.reduce(
    (acc, m) => acc + scoreConcreteMetric(inputs[m.key] ?? 0, m),
    0
  );
  return Math.round(total / def.metrics.length);
}

export function getHealthLabel(
  score: number
): 'On Goal' | 'Almost There' | 'Needs Work' {
  if (score >= 90) return 'On Goal';
  if (score >= 70) return 'Almost There';
  return 'Needs Work';
}

export interface GearSummary {
  key: GearKey;
  label: string;
  color: string;
  current: number;
  optimum: number;
  gap: number;
  statusLabel: 'On Goal' | 'Almost There' | 'Needs Work';
  estMonthlyOpportunity: number;
  metricRows: {
    meta: ConcreteMetricMeta;
    value: number;
    score: number;
    valueText: string;
    targetText: string;
    atGoal: boolean;
  }[];
}

export function getGearSummaries(store: StoreConfig): GearSummary[] {
  const revenueGap = Math.max(0, store.targetRevenue - store.monthlyRevenue);
  const baseRows = GEAR_ORDER.map((key) => {
    const def = GEAR_DEFINITIONS[key];
    const metricRows = def.metrics.map((meta) => {
      const value = store.gearInputs[meta.key] ?? 0;
      const score = scoreConcreteMetric(value, meta);
      return {
        meta,
        value,
        score,
        valueText: formatMetricValue(value, meta),
        targetText: formatMetricTarget(meta),
        atGoal: score >= 95,
      };
    });
    const current = Math.round(
      metricRows.reduce((sum, r) => sum + r.score, 0) / metricRows.length
    );
    const optimum = 100;
    const gap = Math.max(0, optimum - current);

    return {
      key,
      label: def.label,
      color: def.color,
      current,
      optimum,
      gap,
      statusLabel: getHealthLabel(current),
      estMonthlyOpportunity: 0,
      metricRows,
    };
  });

  const totalGearGap = baseRows.reduce((sum, r) => sum + r.gap, 0);
  if (revenueGap > 0 && totalGearGap > 0) {
    let allocated = 0;
    baseRows.forEach((row) => {
      row.estMonthlyOpportunity = Math.round((revenueGap * row.gap) / totalGearGap);
      allocated += row.estMonthlyOpportunity;
    });
    // Adjust rounding remainder onto the largest-gap gear so sums match exactly
    const diff = Math.round(revenueGap - allocated);
    if (diff !== 0) {
      const biggest = [...baseRows].sort((a, b) => b.gap - a.gap)[0];
      biggest.estMonthlyOpportunity = Math.max(0, biggest.estMonthlyOpportunity + diff);
    }
  }

  return baseRows;
}

export function getOverallMetrics(store: StoreConfig) {
  const summaries = getGearSummaries(store);
  const overallCurrent = Math.round(
    summaries.reduce((acc, g) => acc + g.current, 0) / summaries.length
  );
  const overallOptimum = 100;
  const totalGap = Math.max(0, overallOptimum - overallCurrent);
  const roas = store.adSpend > 0 ? store.adRevenue / store.adSpend : store.gearInputs.adRoas;
  const acos = store.adRevenue > 0 ? (store.adSpend / store.adRevenue) * 100 : store.gearInputs.adAcosPct;
  const revenueGap = Math.max(0, store.targetRevenue - store.monthlyRevenue);
  const revenueProgressPct =
    store.targetRevenue > 0
      ? Math.min(100, Math.round((store.monthlyRevenue / store.targetRevenue) * 100))
      : 100;
  const estTotalUpside = revenueGap;
  const weakestGear = [...summaries].sort((a, b) => a.current - b.current)[0];
  return {
    summaries,
    overallCurrent,
    overallOptimum,
    totalGap,
    alignmentPct: overallCurrent,
    roas,
    acos,
    revenueGap,
    revenueProgressPct,
    estTotalUpside,
    weakestGear,
  };
}

export function generateSmartSuggestions(
  store: StoreConfig,
  products: ProductSku[],
  existingActions: ActionItem[]
): ActionItem[] {
  const resolvedKeys = new Set(
    existingActions
      .filter((a) => a.suggestionKey)
      .map((a) => a.suggestionKey as string)
  );
  const resolvedTitles = new Set(
    existingActions.map((a) => a.title.toLowerCase().trim())
  );

  const suggestions: (ActionItem & { _weight: number })[] = [];

  for (const gearKey of GEAR_ORDER) {
    const def = GEAR_DEFINITIONS[gearKey];
    for (const meta of def.metrics) {
      const value = store.gearInputs[meta.key] ?? 0;
      const metricScore = scoreConcreteMetric(value, meta);
      const gap = 100 - metricScore;
      if (gap < 10) continue;

      const sugKey = `metric-${meta.key}`;
      const title = meta.actionTitle(value, meta.target);
      if (resolvedKeys.has(sugKey) || resolvedTitles.has(title.toLowerCase())) {
        continue;
      }

      const priority: ActionPriority =
        gap >= 30 ? 'high' : gap >= 18 ? 'medium' : 'low';

      suggestions.push({
        id: `sug-${sugKey}`,
        ownerId: store.ownerId,
        storeId: store.id,
        title,
        gear: gearKey,
        priority,
        impactPoints: Math.min(12, Math.max(2, Math.round(gap / 4))),
        estRevenueLift: 0,
        rationale: meta.actionRationale(value, meta.target),
        status: 'open',
        isSuggested: true,
        suggestionKey: sugKey,
        targetMetricKey: meta.key,
        targetMetricDelta: meta.applyDelta,
        _weight: Math.max(0.1, gap * meta.revenueWeight),
      });
    }
  }

  // Concrete SKU-level alerts
  const lowStockSkus = products.filter(
    (p) => p.status !== 'paused' && p.dailySales > 0 && p.stockQty / p.dailySales < 14
  );
  if (lowStockSkus.length > 0) {
    const worst = lowStockSkus.sort(
      (a, b) => a.stockQty / a.dailySales - b.stockQty / b.dailySales
    )[0];
    const daysLeft = Math.max(0, Math.round(worst.stockQty / worst.dailySales));
    const sugKey = `sku-stock-${worst.sku}`;
    if (!resolvedKeys.has(sugKey)) {
      suggestions.push({
        id: `sug-${sugKey}`,
        ownerId: store.ownerId,
        storeId: store.id,
        title: `Restock ${worst.title} (${daysLeft} days left)`,
        gear: 'inventory',
        priority: 'high',
        impactPoints: 6,
        estRevenueLift: 0,
        rationale: `${worst.sku} has ${worst.stockQty} units left at ${worst.dailySales.toFixed(1)} sold/day. Reordering now prevents running out of stock.`,
        status: 'open',
        isSuggested: true,
        suggestionKey: sugKey,
        _weight: 2.2,
      });
    }
  }

  const weakRoasSkus = products.filter(
    (p) => p.adSpendMonthly >= 250 && p.adRevenueMonthly / p.adSpendMonthly < 2.2
  );
  if (weakRoasSkus.length > 0) {
    const worst = weakRoasSkus.sort(
      (a, b) => a.adRevenueMonthly / a.adSpendMonthly - b.adRevenueMonthly / b.adSpendMonthly
    )[0];
    const skuRoas = worst.adRevenueMonthly / worst.adSpendMonthly;
    const sugKey = `sku-roas-${worst.sku}`;
    if (!resolvedKeys.has(sugKey)) {
      suggestions.push({
        id: `sug-${sugKey}`,
        ownerId: store.ownerId,
        storeId: store.id,
        title: `Cut wasted ad spend on ${worst.title} (${skuRoas.toFixed(1)}x ROAS)`,
        gear: 'ads',
        priority: 'high',
        impactPoints: 5,
        estRevenueLift: 0,
        rationale: `${worst.sku} returns only ${skuRoas.toFixed(2)}x on ads. Shifting spend to higher-converting products raises overall profit.`,
        status: 'open',
        isSuggested: true,
        suggestionKey: sugKey,
        _weight: 1.9,
      });
    }
  }

  const lowMarginSkus = products.filter(
    (p) => p.price > 0 && (p.price - p.cost) / p.price < 0.45
  );
  if (lowMarginSkus.length > 0) {
    const worst = lowMarginSkus[0];
    const marginPct = Math.round(((worst.price - worst.cost) / worst.price) * 100);
    const sugKey = `sku-margin-${worst.sku}`;
    if (!resolvedKeys.has(sugKey)) {
      suggestions.push({
        id: `sug-${sugKey}`,
        ownerId: store.ownerId,
        storeId: store.id,
        title: `Check profit margin on ${worst.title} (${marginPct}% gross)`,
        gear: 'pricing',
        priority: 'medium',
        impactPoints: 4,
        estRevenueLift: 0,
        rationale: `${worst.sku} keeps ${marginPct}% before fees and ads. Raising price slightly or lowering unit cost leaves more profit.`,
        status: 'open',
        isSuggested: true,
        suggestionKey: sugKey,
        _weight: 1.3,
      });
    }
  }

  // Normalize estRevenueLift across all suggested actions so they sum EXACTLY to targetRevenue - monthlyRevenue
  const revenueGap = Math.max(0, store.targetRevenue - store.monthlyRevenue);
  const totalWeight = suggestions.reduce((sum, s) => sum + s._weight, 0);
  if (revenueGap > 0 && totalWeight > 0) {
    let allocated = 0;
    suggestions.forEach((s) => {
      s.estRevenueLift = Math.round((revenueGap * s._weight) / totalWeight);
      allocated += s.estRevenueLift;
    });
    const diff = Math.round(revenueGap - allocated);
    if (diff !== 0 && suggestions.length > 0) {
      const top = [...suggestions].sort((a, b) => b._weight - a._weight)[0];
      top.estRevenueLift = Math.max(0, top.estRevenueLift + diff);
    }
  }

  const priorityRank: Record<ActionPriority, number> = { high: 0, medium: 1, low: 2 };
  return suggestions
    .sort((a, b) => {
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }
      return b.estRevenueLift - a.estRevenueLift;
    })
    .map(({ _weight: _omit, ...rest }) => rest);
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount >= 1000 ? 0 : 2,
  }).format(amount);
}
