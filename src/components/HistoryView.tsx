import React, { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { CurrencyCode, GearSnapshot, StoreConfig } from '../types';
import { formatCurrency, getOverallMetrics } from '../lib/optimizer';
import { MAX_SNAPSHOT_LABEL_LENGTH } from '../lib/validation';
import { TrendChart } from './TrendChart';

interface HistoryViewProps {
  store: StoreConfig;
  snapshots: GearSnapshot[];
  currency: CurrencyCode;
  onCaptureSnapshot: (label: string) => Promise<void>;
  onDeleteSnapshot: (snap: GearSnapshot) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  store,
  snapshots,
  currency,
  onCaptureSnapshot,
  onDeleteSnapshot,
}) => {
  const defaultLabel = () => {
    const now = new Date();
    return `${now.toLocaleString('en-US', { month: 'short' })} ${now.getDate()} Check-in`;
  };
  const [label, setLabel] = useState(defaultLabel);
  const [saving, setSaving] = useState(false);

  const overall = getOverallMetrics(store);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    try {
      await onCaptureSnapshot(label.trim().slice(0, MAX_SNAPSHOT_LABEL_LENGTH));
      setLabel(defaultLabel());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#2B231D]">4-Gear Progress History</h2>
          <p className="text-xs text-[#7C6D5E] mt-0.5">
            Capture immutable checkpoints to track Listing, Pricing, Inventory, and Ads toward optimum.
          </p>
        </div>

        <form onSubmit={handleSave} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            required
            maxLength={MAX_SNAPSHOT_LABEL_LENGTH}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Checkpoint label"
            className="w-48 sm:w-56 px-3 py-2 text-xs bg-[#FFFDF9] border border-[#E2D8C7] rounded-lg text-[#2B231D] focus:outline-none focus:border-[#355C70]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Snapshot'}</span>
          </button>
        </form>
      </div>

      {/* Progression Trend Chart */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl p-6">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h3 className="text-sm font-semibold text-[#2B231D]">
            Gear Trajectory vs Optimum Benchmark
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#5C4E41]">
            Current avg: {overall.overallCurrent} / {overall.overallOptimum} opt
          </span>
        </div>
        <TrendChart snapshots={snapshots} />
      </section>

      {/* Checkpoint Ledger */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2D8C7]">
          <h3 className="text-sm font-semibold text-[#2B231D]">Saved Checkpoints</h3>
        </div>
        {snapshots.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-[#7C6D5E]">
            No snapshots saved yet. Record a checkpoint above to start tracking improvement over time.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-[#E2D8C7] bg-[#FBF7F0] text-[11px] font-semibold text-[#7C6D5E]">
                  <th className="py-3 px-6">Checkpoint</th>
                  <th className="py-3 px-3 text-right">Overall</th>
                  <th className="py-3 px-3 text-right">Listing</th>
                  <th className="py-3 px-3 text-right">Pricing</th>
                  <th className="py-3 px-3 text-right">Inventory</th>
                  <th className="py-3 px-3 text-right">Ads</th>
                  <th className="py-3 px-3 text-right">Revenue</th>
                  <th className="py-3 px-6 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2D8C7] text-xs font-mono tabular-nums">
                {[...snapshots].reverse().map((s) => (
                  <tr key={s.id} className="hover:bg-[#FBF7F0]">
                    <td className="py-3 px-6 font-sans text-sm font-medium text-[#2B231D]">
                      {s.label}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#2B231D]">
                      {s.overallScore}
                    </td>
                    <td className="py-3 px-3 text-right text-[#355C70]">
                      {s.listingScore}/{s.listingOptimum}
                    </td>
                    <td className="py-3 px-3 text-right text-[#3B6B4C]">
                      {s.pricingScore}/{s.pricingOptimum}
                    </td>
                    <td className="py-3 px-3 text-right text-[#B5761E]">
                      {s.inventoryScore}/{s.inventoryOptimum}
                    </td>
                    <td className="py-3 px-3 text-right text-[#7A4E61]">
                      {s.adsScore}/{s.adsOptimum}
                    </td>
                    <td className="py-3 px-3 text-right text-[#2B231D]">
                      {formatCurrency(s.monthlyRevenue, currency)}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        onClick={() => onDeleteSnapshot(s)}
                        aria-label={`Delete snapshot ${s.label}`}
                        className="p-1.5 text-[#7C6D5E] hover:text-[#A13A32] rounded-md hover:bg-[#F5DFDC] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
