import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import type { ActionItem, CurrencyCode, GearKey, ProductSku, StoreConfig } from '../types';
import {
  formatCurrency,
  GEAR_DEFINITIONS,
  getOverallMetrics,
} from '../lib/optimizer';
import { FourGearInfographic } from './FourGearInfographic';

interface OverviewViewProps {
  store: StoreConfig;
  products: ProductSku[];
  suggestions: ActionItem[];
  currency: CurrencyCode;
  selectedGear: GearKey | null;
  onSelectGear: (gear: GearKey | null) => void;
  onOpenTuneView: (gear: GearKey) => void;
  onOpenActionsView: () => void;
  onApplyAction: (action: ActionItem) => void;
  onDismissAction: (action: ActionItem) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  store,
  products,
  suggestions,
  currency,
  selectedGear,
  onSelectGear,
  onOpenTuneView,
  onOpenActionsView,
  onApplyAction,
  onDismissAction,
}) => {
  const [showAllActions, setShowAllActions] = useState(false);

  const overall = useMemo(() => getOverallMetrics(store), [store]);

  const rankedSuggestions = useMemo(() => {
    return selectedGear
      ? suggestions.filter((s) => s.gear === selectedGear)
      : suggestions;
  }, [suggestions, selectedGear]);

  const visibleSuggestions = showAllActions
    ? rankedSuggestions
    : rankedSuggestions.slice(0, 6);

  const totalActionLift = rankedSuggestions.reduce((sum, a) => sum + a.estRevenueLift, 0);

  const lowStockCount = products.filter(
    (p) => p.status !== 'paused' && p.dailySales > 0 && p.stockQty / p.dailySales < 14
  ).length;

  const gearScoreMap: Record<GearKey, number> = {
    listing: store.listingScore,
    pricing: store.pricingScore,
    inventory: store.inventoryScore,
    ads: store.adsScore,
  };

  return (
    <div className="space-y-6">
      {/* View-Only Revenue Goal Summary Card */}
      <section
        aria-label="Revenue Goal Overview"
        className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 flex-1">
            <div>
              <div className="text-xs text-[#7C6D5E] mb-1">Current Monthly Revenue</div>
              <div className="text-2xl font-mono tabular-nums font-semibold text-[#2B231D]">
                {formatCurrency(store.monthlyRevenue, currency)}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#7C6D5E] mb-1">Target Monthly Revenue</div>
              <div className="text-2xl font-mono tabular-nums font-semibold text-[#3B6B4C]">
                {formatCurrency(store.targetRevenue, currency)}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#7C6D5E] mb-1">Gap to Target</div>
              <div className="text-2xl font-mono tabular-nums font-semibold text-[#2B231D]">
                {overall.revenueGap > 0
                  ? `+${formatCurrency(overall.revenueGap, currency)}`
                  : 'Reached'}
                {overall.revenueGap > 0 && (
                  <span className="text-xs font-normal text-[#7C6D5E] ml-1">/mo</span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => onOpenTuneView('listing')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#355C70] hover:text-[#233C32] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <span>Edit in 4 Gears</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Progress Toward Target Revenue */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#5C4E41] font-medium">
              Revenue Progress:{' '}
              <span className="font-mono tabular-nums text-[#2B231D]">
                {overall.revenueProgressPct}%
              </span>{' '}
              of target
            </span>
            <span className="font-mono tabular-nums text-[#7C6D5E]">
              {formatCurrency(store.monthlyRevenue, currency)} / {formatCurrency(store.targetRevenue, currency)}
            </span>
          </div>
          <div className="relative h-2.5 w-full bg-[#ECE5D8] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3B6B4C] rounded-full transition-all duration-300"
              style={{ width: `${overall.revenueProgressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#7C6D5E] mt-2">
            Gear upsides and action estimates below automatically split your exact{' '}
            <strong className="text-[#5C4E41]">
              {formatCurrency(overall.revenueGap, currency)}/mo
            </strong>{' '}
            gap based on where each gear is furthest below target.
          </p>
        </div>
      </section>

      {/* Compact KPI Summary Strip */}
      <div className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D8C7]">
        <div className="p-5">
          <div className="text-xs text-[#7C6D5E] mb-1">Overall Gear Level</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#2B231D]">
            {overall.overallCurrent}%
          </div>
          <div className="text-xs text-[#7C6D5E] mt-1">
            Lowest: <span className="font-medium text-[#2B231D]">{overall.weakestGear.label}</span> ({overall.weakestGear.current}%)
          </div>
        </div>

        <div className="p-5 border-l border-[#E2D8C7] lg:border-l-0">
          <div className="text-xs text-[#7C6D5E] mb-1">Conversion Rate</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#2B231D]">
            {store.gearInputs.listingConvRate}%
          </div>
          <div className="text-xs text-[#7C6D5E] mt-1 font-mono tabular-nums">
            {formatCurrency(store.avgOrderValue, currency)} avg order value
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-[#7C6D5E] mb-1">Ads Return (ROAS)</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#2B231D]">
            {store.gearInputs.adRoas.toFixed(1)}x
          </div>
          <div className="text-xs text-[#7C6D5E] mt-1 font-mono tabular-nums">
            {store.gearInputs.adAcosPct}% ACoS · {formatCurrency(store.adSpend, currency)} spend
          </div>
        </div>

        <div className="p-5 border-l border-[#E2D8C7] lg:border-l-0">
          <div className="text-xs text-[#7C6D5E] mb-1">Inventory Health</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#2B231D]">
            {store.gearInputs.inStockRatePct}%
          </div>
          <div className="text-xs text-[#7C6D5E] mt-1">
            {lowStockCount > 0
              ? `${lowStockCount} SKU${lowStockCount > 1 ? 's' : ''} under 14 days`
              : `${store.gearInputs.daysOfStock} days avg cover`}
          </div>
        </div>
      </div>

      {/* Ring-Only 4-Gear Infographic */}
      <FourGearInfographic
        store={store}
        currency={currency}
        selectedGear={selectedGear}
        onSelectGear={onSelectGear}
        onOpenTuneView={onOpenTuneView}
      />

      {/* Immediate Actions Ranked by Priority to Reach Target Revenue */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2D8C7] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#2B231D]">
              Immediate Actions by Priority
            </h3>
            <p className="text-xs text-[#7C6D5E] mt-0.5">
              {selectedGear
                ? `${rankedSuggestions.length} actions for ${GEAR_DEFINITIONS[selectedGear].label} contributing +${formatCurrency(totalActionLift, currency)}/mo toward your target.`
                : `Ranked by priority and share of your ${formatCurrency(overall.revenueGap, currency)}/mo revenue gap.`}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {selectedGear && (
              <button
                onClick={() => onSelectGear(null)}
                className="text-xs font-medium text-[#5C4E41] hover:text-[#2B231D] whitespace-nowrap cursor-pointer"
              >
                Clear filter
              </button>
            )}
            <button
              onClick={onOpenActionsView}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#355C70] hover:text-[#233C32] whitespace-nowrap cursor-pointer"
            >
              <span>Full action plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Exact Revenue Bridge Strip */}
        {rankedSuggestions.length > 0 && (
          <div className="px-6 py-3 bg-[#FBF7F0] border-b border-[#E2D8C7] flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs font-mono tabular-nums text-[#5C4E41]">
            <span>
              Current: <strong className="text-[#2B231D]">{formatCurrency(store.monthlyRevenue, currency)}/mo</strong>
            </span>
            <span aria-hidden="true">+</span>
            <span>
              {selectedGear ? `${GEAR_DEFINITIONS[selectedGear].label} Actions` : `Est. Lift (${rankedSuggestions.length} actions)`}:{' '}
              <strong className="text-[#3B6B4C]">{formatCurrency(totalActionLift, currency)}/mo</strong>
            </span>
            <span aria-hidden="true">{selectedGear ? '→' : '='}</span>
            <span>
              Target: <strong className="text-[#2B231D]">{formatCurrency(store.targetRevenue, currency)}/mo</strong>
            </span>
          </div>
        )}

        {visibleSuggestions.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#2B231D] mb-1">
              {selectedGear
                ? `${GEAR_DEFINITIONS[selectedGear].label} is on target`
                : 'No remaining gap actions'}
            </p>
            <p className="text-xs text-[#7C6D5E]">
              Raise your Target Revenue or update your gear numbers anytime to generate new actions.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2D8C7]">
            {visibleSuggestions.map((item, idx) => {
              const gearMeta = GEAR_DEFINITIONS[item.gear];
              const rankLabel = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FBF7F0] transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <span
                      className="text-sm font-mono tabular-nums font-semibold text-[#9A8B7A] pt-0.5 shrink-0 w-6"
                      aria-label={`Priority rank ${idx + 1}`}
                    >
                      {rankLabel}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-1">
                        <span
                          className={
                            item.priority === 'high'
                              ? 'text-[#A13A32] font-semibold'
                              : item.priority === 'medium'
                                ? 'text-[#9A5D11] font-semibold'
                                : 'text-[#5C4E41] font-medium'
                          }
                        >
                          {item.priority === 'high'
                            ? 'High priority'
                            : item.priority === 'medium'
                              ? 'Medium priority'
                              : 'Low priority'}
                        </span>
                        <span className="text-[#CFC2AC]" aria-hidden="true">·</span>
                        <span
                          className="font-semibold"
                          style={{ color: gearMeta.color }}
                        >
                          {gearMeta.label} ({gearScoreMap[item.gear]}%)
                        </span>
                        <span className="text-[#CFC2AC]" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#3B6B4C] font-medium">
                          +{formatCurrency(item.estRevenueLift, currency)}/mo of gap
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#2B231D] mb-0.5">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#7C6D5E] max-w-3xl leading-relaxed">
                        {item.rationale}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-10 lg:pl-0">
                    <button
                      onClick={() => onApplyAction(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>
                    <button
                      onClick={() => onDismissAction(item)}
                      aria-label={`Skip ${item.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7C6D5E] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] hover:border-[#CFC2AC] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Skip</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {rankedSuggestions.length > 6 && (
          <div className="px-6 py-3 border-t border-[#E2D8C7] bg-[#FBF7F0] text-center">
            <button
              onClick={() => setShowAllActions((v) => !v)}
              className="text-xs font-medium text-[#355C70] hover:text-[#233C32] cursor-pointer"
            >
              {showAllActions
                ? 'Show top 6 priority actions'
                : `Show all ${rankedSuggestions.length} ranked actions`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
