import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Save } from 'lucide-react';
import type { CurrencyCode, GearInputKey, GearKey, StoreConfig } from '../types';
import {
  computeGearScoreFromInputs,
  formatMetricTarget,
  GEAR_DEFINITIONS,
  GEAR_ORDER,
  getHealthLabel,
  scoreConcreteMetric,
} from '../lib/optimizer';
import { CURRENCIES, clamp, GEAR_INPUT_BOUNDS, MAX_STORE_NAME_LENGTH } from '../lib/validation';

interface GearTunerViewProps {
  store: StoreConfig;
  activeGear: GearKey;
  onChangeActiveGear: (gear: GearKey) => void;
  onSaveStore: (updated: StoreConfig) => Promise<void>;
  saving: boolean;
}

export const GearTunerView: React.FC<GearTunerViewProps> = ({
  store,
  activeGear,
  onChangeActiveGear,
  onSaveStore,
  saving,
}) => {
  const [draft, setDraft] = useState<StoreConfig>(store);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(store);
    setDirty(false);
  }, [store]);

  const updateInput = (gear: GearKey, key: GearInputKey, rawValue: number) => {
    const b = GEAR_INPUT_BOUNDS[key];
    const num = clamp(Number.isFinite(rawValue) ? rawValue : 0, b.min, b.max);
    const val = Math.round(num * 10) / 10;

    setDraft((prev) => {
      const nextInputs = { ...prev.gearInputs, [key]: val };
      const score = computeGearScoreFromInputs(gear, nextInputs);
      const next: StoreConfig = {
        ...prev,
        gearInputs: nextInputs,
        [`${gear}Score`]: score,
      };
      // Keep store conversionRate synced with listingConvRate for clarity
      if (key === 'listingConvRate') {
        next.conversionRate = val;
      }
      return next;
    });
    setDirty(true);
  };

  const updateField = <K extends keyof StoreConfig>(key: K, value: StoreConfig[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      // Automatically compute ROAS & ACoS when user edits Ad Spend or Ad Revenue
      if (key === 'adSpend' || key === 'adRevenue') {
        const spend = Number(next.adSpend);
        const rev = Number(next.adRevenue);
        if (spend > 0 && rev >= 0) {
          const nextRoas = Math.round(clamp(rev / spend, 0, 50) * 10) / 10;
          const nextAcos = rev > 0 ? Math.round(clamp((spend / rev) * 100, 0, 500)) : 0;
          const nextInputs = {
            ...next.gearInputs,
            adRoas: nextRoas,
            adAcosPct: nextAcos,
          };
          next.gearInputs = nextInputs;
          next.adsScore = computeGearScoreFromInputs('ads', nextInputs);
        }
      }
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    await onSaveStore(draft);
    setDirty(false);
  };

  const handleReset = () => {
    setDraft(store);
    setDirty(false);
  };

  const def = GEAR_DEFINITIONS[activeGear];
  const currentScore = computeGearScoreFromInputs(activeGear, draft.gearInputs);

  return (
    <div className="space-y-6">
      {/* Top Save Bar + Basic Store Numbers */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#2B231D]">Store Details</h2>
            <p className="text-xs text-[#7C6D5E] mt-0.5">
              Enter your basic sales and ad totals. ROAS and ACoS update automatically in the Ads gear.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {dirty && (
              <button
                onClick={handleReset}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5C4E41] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Numbers'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <label className="block lg:col-span-2">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Store Name</span>
            <input
              type="text"
              maxLength={MAX_STORE_NAME_LENGTH}
              value={draft.storeName}
              onChange={(e) => updateField('storeName', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Currency</span>
            <select
              value={draft.currency}
              onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Current Revenue</span>
            <input
              type="number"
              min={0}
              step={100}
              value={draft.monthlyRevenue}
              onChange={(e) => updateField('monthlyRevenue', clamp(Number(e.target.value), 0, 1000000000))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Target Revenue</span>
            <input
              type="number"
              min={0}
              step={100}
              value={draft.targetRevenue}
              onChange={(e) => updateField('targetRevenue', clamp(Number(e.target.value), 0, 1000000000))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#3B6B4C]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Avg. Order Value</span>
            <input
              type="number"
              min={0}
              step={1}
              value={draft.avgOrderValue}
              onChange={(e) => updateField('avgOrderValue', clamp(Number(e.target.value), 0, 1000000))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Monthly Ad Spend</span>
            <input
              type="number"
              min={0}
              step={100}
              value={draft.adSpend}
              onChange={(e) => updateField('adSpend', clamp(Number(e.target.value), 0, 100000000))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#5C4E41] block mb-1">Monthly Ad Sales</span>
            <input
              type="number"
              min={0}
              step={100}
              value={draft.adRevenue}
              onChange={(e) => updateField('adRevenue', clamp(Number(e.target.value), 0, 1000000000))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
            />
          </label>

          <div className="lg:col-span-3 flex items-end">
            <div className="w-full px-3.5 py-2 border border-[#E2D8C7] rounded-lg bg-[#F4EFE7] flex items-center justify-between text-xs">
              <span className="text-[#7C6D5E]">Auto-calculated from Ad Spend &amp; Ad Sales:</span>
              <span className="font-mono tabular-nums text-[#2B231D] font-medium">
                ROAS {draft.gearInputs.adRoas.toFixed(1)}x · ACoS {draft.gearInputs.adAcosPct}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Gear Tabs + 4 Concrete Number Inputs per Gear */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden">
        <div className="px-6 pt-5 border-b border-[#E2D8C7] flex items-center gap-6 overflow-x-auto">
          {GEAR_ORDER.map((gKey) => {
            const gDef = GEAR_DEFINITIONS[gKey];
            const score = computeGearScoreFromInputs(gKey, draft.gearInputs);
            const active = activeGear === gKey;
            return (
              <button
                key={gKey}
                onClick={() => onChangeActiveGear(gKey)}
                className={`pb-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                  active
                    ? 'text-[#2B231D]'
                    : 'border-transparent text-[#7C6D5E] hover:text-[#2B231D]'
                }`}
                style={{ borderColor: active ? gDef.color : 'transparent' }}
              >
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: gDef.color }}
                />
                <span>{gDef.label}</span>
                <span className="text-xs font-mono tabular-nums text-[#7C6D5E]">
                  {score}%
                </span>
              </button>
            );
          })}
        </div>

        <div className="p-6 space-y-6">
          {/* Active Gear Result Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E2D8C7]">
            <div>
              <h3 className="text-lg font-semibold text-[#2B231D]">
                {def.label} — {currentScore}% of goal
              </h3>
              <p className="text-xs text-[#7C6D5E] mt-0.5">
                {def.summary} {def.platformSource}.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-40 h-2.5 bg-[#ECE5D8] rounded-full relative">
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-all duration-200"
                  style={{ width: `${currentScore}%`, backgroundColor: def.color }}
                />
                <div className="absolute -top-0.5 -bottom-0.5 right-0 w-0.5 bg-[#2B231D]" />
              </div>
              <span className="text-xs font-medium text-[#5C4E41] whitespace-nowrap">
                {getHealthLabel(currentScore)}
              </span>
            </div>
          </div>

          {/* 4 Concrete Input Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {def.metrics.map((m) => {
              const val = draft.gearInputs[m.key];
              const pct = scoreConcreteMetric(val, m);
              const atGoal = pct >= 95;
              return (
                <div
                  key={m.key}
                  className="p-4 border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#2B231D] flex items-center gap-1.5">
                        <span>{m.label}</span>
                        {atGoal && <Check className="w-4 h-4 text-[#3B6B4C]" />}
                      </div>
                      <p className="text-xs text-[#7C6D5E] mt-0.5">{m.sourceHint}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono tabular-nums font-semibold text-[#2B231D]">
                        {pct}%
                      </div>
                      <div className="text-[11px] text-[#7C6D5E]">
                        Goal: {formatMetricTarget(m)}
                      </div>
                    </div>
                  </div>

                  {/* Direct Number Input with Unit */}
                  <div className="flex items-center gap-3">
                    <div className="relative flex items-center w-36 shrink-0">
                      <input
                        type="number"
                        min={m.min}
                        max={m.max}
                        step={m.step}
                        value={val}
                        onChange={(e) => updateInput(activeGear, m.key, Number(e.target.value))}
                        className="w-full px-3 py-2 pr-14 text-sm font-mono tabular-nums font-medium border border-[#CFC2AC] rounded-lg bg-[#FFFDF9] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                      />
                      <span className="absolute right-3 text-xs text-[#7C6D5E] pointer-events-none">
                        {m.unit}
                      </span>
                    </div>

                    <div className="flex-1">
                      <div className="h-2 w-full bg-[#E2D8C7] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: atGoal ? '#3B6B4C' : def.color,
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-[#7C6D5E] mt-1">
                        {m.direction === 'lower' ? 'Lower is better' : 'Higher is better'}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#5C4E41] leading-relaxed">
                    Why this target: {m.benchmarkNote}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
