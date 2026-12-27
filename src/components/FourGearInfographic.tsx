import React, { useMemo } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { CurrencyCode, GearKey, StoreConfig } from '../types';
import {
  formatCurrency,
  GEAR_DEFINITIONS,
  getGearSummaries,
} from '../lib/optimizer';

interface FourGearInfographicProps {
  store: StoreConfig;
  currency: CurrencyCode;
  selectedGear: GearKey | null;
  onSelectGear: (gear: GearKey | null) => void;
  onOpenTuneView: (gear: GearKey) => void;
}

export const FourGearInfographic: React.FC<FourGearInfographicProps> = ({
  store,
  currency,
  selectedGear,
  onSelectGear,
  onOpenTuneView,
}) => {
  const summaries = useMemo(() => getGearSummaries(store), [store]);

  const statusColor = (score: number) =>
    score >= 90 ? '#3B6B4C' : score >= 70 ? '#9A5D11' : '#A13A32';

  return (
    <section
      aria-label="4-Gear Ring Infographic"
      className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#E2D8C7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#2B231D] tracking-tight">
            4-Gear Performance vs Optimum
          </h2>
          <p className="text-xs text-[#7C6D5E] mt-0.5">
            Each ring compares your current gear level against hitting all 4 Amazon/eBay target metrics (100%).
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#7C6D5E] shrink-0">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-2 rounded-xs bg-[#355C70]" />
            Current level
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3.5 h-0 border-t-2 border-dashed border-[#2B231D]" />
            Optimum (100%)
          </span>
        </div>
      </div>

      {/* 4 Rings Grid */}
      <div className="p-6 bg-[#FBF7F0] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {summaries.map((gear) => {
          const isSelected = selectedGear === gear.key;
          const radius = 56;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference * (1 - gear.current / 100);

          return (
            <div
              key={gear.key}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => onSelectGear(isSelected ? null : gear.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectGear(isSelected ? null : gear.key);
                }
              }}
              className={`p-5 rounded-xl border bg-[#FFFDF9] transition-colors cursor-pointer flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-[#355C70] ${
                isSelected
                  ? 'border-[#355C70]'
                  : 'border-[#E2D8C7] hover:border-[#CFC2AC]'
              }`}
            >
              {/* Ring Title & Status */}
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: gear.color }}
                  />
                  <span className="text-base font-semibold text-[#2B231D]">
                    {gear.label}
                  </span>
                </div>
                <span
                  className="text-xs font-medium whitespace-nowrap"
                  style={{ color: statusColor(gear.current) }}
                >
                  {gear.statusLabel}
                </span>
              </div>

              {/* Circular Progress Ring */}
              <div className="relative w-36 h-36 mx-auto my-2">
                <svg
                  viewBox="0 0 140 140"
                  className="w-full h-full -rotate-90"
                  aria-label={`${gear.label}: ${gear.current}% of 100% optimum`}
                >
                  {/* Dashed Optimum Target Ring */}
                  <circle
                    cx="70"
                    cy="70"
                    r="65"
                    fill="none"
                    stroke="#2B231D"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  {/* Background track */}
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#ECE5D8"
                    strokeWidth="11"
                  />
                  {/* Current Level Arc */}
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={gear.color}
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-semibold font-mono tabular-nums text-[#2B231D]">
                    {gear.current}%
                  </span>
                  <span className="text-[11px] text-[#7C6D5E]">
                    {gear.gap > 0 ? `${gear.gap}% below goal` : 'At optimum'}
                  </span>
                </div>
              </div>

              {/* Est Share of User's Revenue Gap */}
              <div className="text-center text-xs font-mono tabular-nums mb-4">
                {gear.estMonthlyOpportunity > 0 ? (
                  <span className="text-[#3B6B4C] font-medium">
                    +{formatCurrency(gear.estMonthlyOpportunity, currency)}/mo of target gap
                  </span>
                ) : gear.gap === 0 ? (
                  <span className="text-[#3B6B4C] font-medium">On target</span>
                ) : (
                  <span className="text-[#7C6D5E]">Revenue goal reached</span>
                )}
              </div>

              {/* Concrete Amazon/eBay Numbers Underneath */}
              <div className="pt-3 border-t border-[#E2D8C7] space-y-2 text-xs flex-1">
                {gear.metricRows.map((row) => (
                  <div
                    key={row.meta.key}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-[#7C6D5E] truncate flex items-center gap-1">
                      <span>{row.meta.shortLabel}</span>
                      {row.atGoal && (
                        <Check
                          className="w-3 h-3 text-[#3B6B4C] shrink-0"
                          aria-label="Target met"
                        />
                      )}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      <strong className="text-[#2B231D]">{row.valueText}</strong>
                      <span className="text-[#9A8B7A]"> / {row.targetText}</span>
                    </span>
                  </div>
                ))}
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenTuneView(gear.key);
                }}
                className="mt-4 pt-3 border-t border-[#E2D8C7] inline-flex items-center justify-center gap-1 text-xs font-medium text-[#355C70] hover:text-[#233C32] cursor-pointer"
              >
                <span>Update {gear.label}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer filter hint */}
      <div className="px-6 py-3 border-t border-[#E2D8C7] bg-[#FFFDF9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#7C6D5E]">
        <span>
          {selectedGear
            ? `Filtering immediate actions below to ${GEAR_DEFINITIONS[selectedGear].label}.`
            : 'Click any ring to filter the priority action list below to that gear.'}
        </span>
        {selectedGear && (
          <button
            onClick={() => onSelectGear(null)}
            className="text-xs font-medium text-[#2B231D] hover:underline whitespace-nowrap cursor-pointer"
          >
            Show all gears
          </button>
        )}
      </div>
    </section>
  );
};
