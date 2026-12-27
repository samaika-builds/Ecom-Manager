import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { ActionItem, ActionPriority, CurrencyCode, GearKey } from '../types';
import { formatCurrency, GEAR_DEFINITIONS, GEAR_ORDER } from '../lib/optimizer';
import { clamp, MAX_RATIONALE_LENGTH, MAX_TITLE_LENGTH } from '../lib/validation';

interface ActionsViewProps {
  suggestedActions: ActionItem[];
  savedActions: ActionItem[];
  currency: CurrencyCode;
  onApplyAction: (action: ActionItem) => Promise<void>;
  onDismissAction: (action: ActionItem) => Promise<void>;
  onDeleteAction: (action: ActionItem) => Promise<void>;
  onCreateAction: (payload: {
    title: string;
    gear: GearKey;
    priority: ActionPriority;
    impactPoints: number;
    estRevenueLift: number;
    rationale: string;
  }) => Promise<void>;
}

export const ActionsView: React.FC<ActionsViewProps> = ({
  suggestedActions,
  savedActions,
  currency,
  onApplyAction,
  onDismissAction,
  onDeleteAction,
  onCreateAction,
}) => {
  const [gearFilter, setGearFilter] = useState<'all' | GearKey>('all');
  const [statusTab, setStatusTab] = useState<'open' | 'applied' | 'dismissed'>('open');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [gear, setGear] = useState<GearKey>('listing');
  const [priority, setPriority] = useState<ActionPriority>('high');
  const [estRevenueLift, setEstRevenueLift] = useState(800);
  const [rationale, setRationale] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const combinedOpen = useMemo(() => {
    const rank: Record<ActionPriority, number> = { high: 0, medium: 1, low: 2 };
    const savedOpen = savedActions.filter((a) => a.status === 'open');
    return [...savedOpen, ...suggestedActions].sort((a, b) => {
      if (rank[a.priority] !== rank[b.priority]) {
        return rank[a.priority] - rank[b.priority];
      }
      return b.estRevenueLift - a.estRevenueLift;
    });
  }, [savedActions, suggestedActions]);

  const listForTab = useMemo(() => {
    const base =
      statusTab === 'open'
        ? combinedOpen
        : savedActions.filter((a) => a.status === statusTab);
    return gearFilter === 'all' ? base : base.filter((a) => a.gear === gearFilter);
  }, [statusTab, combinedOpen, savedActions, gearFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !rationale.trim()) return;
    setSubmitting(true);
    try {
      await onCreateAction({
        title: title.trim(),
        gear,
        priority,
        impactPoints: 5,
        estRevenueLift: clamp(estRevenueLift, 0, 10000000),
        rationale: rationale.trim(),
      });
      setTitle('');
      setRationale('');
      setEstRevenueLift(800);
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#2B231D]">Action Plan</h2>
          <p className="text-xs text-[#7C6D5E] mt-0.5">
            Practical next steps based on your real Amazon/eBay numbers that are currently below target.
          </p>
        </div>

        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? 'Close Form' : 'Add Task'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">Task Title</span>
              <input
                type="text"
                required
                maxLength={MAX_TITLE_LENGTH}
                placeholder="e.g. Shoot 2 lifestyle photos for Coffee Grinder"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">Gear</span>
              <select
                value={gear}
                onChange={(e) => setGear(e.target.value as GearKey)}
                className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
              >
                {GEAR_ORDER.map((k) => (
                  <option key={k} value={k}>
                    {GEAR_DEFINITIONS[k].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActionPriority)}
                className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Est. Monthly Sales Impact
              </span>
              <input
                type="number"
                min={0}
                step={50}
                value={estRevenueLift}
                onChange={(e) => setEstRevenueLift(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
              />
            </label>

            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">Notes</span>
              <textarea
                required
                rows={2}
                maxLength={MAX_RATIONALE_LENGTH}
                placeholder="What change will you make and which products does it affect?"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-2 text-xs font-medium text-[#5C4E41] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Task'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EAE2D3] rounded-lg w-fit">
          {(['open', 'applied', 'dismissed'] as const).map((tab) => {
            const count =
              tab === 'open'
                ? combinedOpen.length
                : savedActions.filter((a) => a.status === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setStatusTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusTab === tab
                    ? 'bg-[#FFFDF9] text-[#2B231D] shadow-xs'
                    : 'text-[#5C4E41] hover:text-[#2B231D]'
                }`}
              >
                {tab === 'open' ? 'To Do' : tab === 'applied' ? 'Done' : 'Skipped'} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAE2D3] rounded-lg w-fit overflow-x-auto max-w-full">
          <button
            onClick={() => setGearFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gearFilter === 'all'
                ? 'bg-[#FFFDF9] text-[#2B231D] shadow-xs'
                : 'text-[#5C4E41] hover:text-[#2B231D]'
            }`}
          >
            All Gears
          </button>
          {GEAR_ORDER.map((g) => (
            <button
              key={g}
              onClick={() => setGearFilter(g)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gearFilter === g
                  ? 'bg-[#FFFDF9] text-[#2B231D] shadow-xs'
                  : 'text-[#5C4E41] hover:text-[#2B231D]'
              }`}
            >
              {GEAR_DEFINITIONS[g].label}
            </button>
          ))}
        </div>
      </div>

      {/* Action List */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden">
        {listForTab.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#2B231D] mb-1">
              Nothing in this list yet
            </p>
            <p className="text-xs text-[#7C6D5E]">
              Try switching filters or updating your store numbers under 4 Gears.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2D8C7]">
            {listForTab.map((item, idx) => {
              const gMeta = GEAR_DEFINITIONS[item.gear];
              return (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FBF7F0] transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {statusTab === 'open' && (
                      <span className="text-sm font-mono tabular-nums font-semibold text-[#9A8B7A] pt-0.5 shrink-0 w-6">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-1">
                        <span
                          className={
                            item.priority === 'high'
                              ? 'text-[#A13A32] font-semibold'
                              : item.priority === 'medium'
                                ? 'text-[#9A5D11] font-semibold'
                                : 'text-[#5C4E41]'
                          }
                        >
                          {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} priority
                        </span>
                        <span className="text-[#CFC2AC]" aria-hidden="true">·</span>
                        <span className="font-semibold" style={{ color: gMeta.color }}>
                          {gMeta.label}
                        </span>
                        <span className="text-[#CFC2AC]" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#3B6B4C]">
                          Est. +{formatCurrency(item.estRevenueLift, currency)}/mo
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

                  <div className="flex items-center gap-2 shrink-0">
                    {statusTab === 'open' ? (
                      <>
                        <button
                          onClick={() => onApplyAction(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Done</span>
                        </button>
                        <button
                          onClick={() => onDismissAction(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7C6D5E] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Skip</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => onDeleteAction(item)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7C6D5E] border border-[#E2D8C7] rounded-lg hover:text-[#A13A32] hover:border-[#D9A69F] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
