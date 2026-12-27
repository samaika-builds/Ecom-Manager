import React, { useState } from 'react';
import { Store, X } from 'lucide-react';
import type { CurrencyCode } from '../types';
import { clamp, CURRENCIES, MAX_STORE_NAME_LENGTH } from '../lib/validation';

interface AddStoreModalProps {
  open: boolean;
  saving: boolean;
  onClose: () => void;
  onCreate: (payload: {
    storeName: string;
    currency: CurrencyCode;
    monthlyRevenue: number;
    targetRevenue: number;
    avgOrderValue: number;
    adSpend: number;
    adRevenue: number;
  }) => Promise<void>;
}

export const AddStoreModal: React.FC<AddStoreModalProps> = ({
  open,
  saving,
  onClose,
  onCreate,
}) => {
  const [storeName, setStoreName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [monthlyRevenue, setMonthlyRevenue] = useState('25000');
  const [targetRevenue, setTargetRevenue] = useState('35000');
  const [avgOrderValue, setAvgOrderValue] = useState('60');
  const [adSpend, setAdSpend] = useState('4000');
  const [adRevenue, setAdRevenue] = useState('14000');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = storeName.trim();
    if (!trimmed) {
      setError('Please enter a store name.');
      return;
    }
    setError('');
    await onCreate({
      storeName: trimmed.slice(0, MAX_STORE_NAME_LENGTH),
      currency,
      monthlyRevenue: clamp(Number(monthlyRevenue) || 0, 0, 1000000000),
      targetRevenue: clamp(Number(targetRevenue) || 0, 0, 1000000000),
      avgOrderValue: clamp(Number(avgOrderValue) || 0, 0, 1000000),
      adSpend: clamp(Number(adSpend) || 0, 0, 100000000),
      adRevenue: clamp(Number(adRevenue) || 0, 0, 1000000000),
    });
    setStoreName('');
    setMonthlyRevenue('25000');
    setTargetRevenue('35000');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B231D]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add New Store"
    >
      <div className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-[#E2D8C7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-[#2F4F42]" />
            <h3 className="text-base font-semibold text-[#2B231D]">Add New Store</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-[#7C6D5E] hover:text-[#2B231D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs text-[#A13A32] bg-[#FBF0EE] border border-[#E6BFB9] rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Store Name
              </span>
              <input
                type="text"
                required
                autoFocus
                maxLength={MAX_STORE_NAME_LENGTH}
                placeholder="e.g. Harbor Ceramic Studio"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Currency
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 text-sm border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Avg. Order Value
              </span>
              <input
                type="number"
                min={0}
                step="1"
                value={avgOrderValue}
                onChange={(e) => setAvgOrderValue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Current Monthly Revenue
              </span>
              <input
                type="number"
                min={0}
                step="100"
                value={monthlyRevenue}
                onChange={(e) => setMonthlyRevenue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Target Monthly Revenue
              </span>
              <input
                type="number"
                min={0}
                step="100"
                value={targetRevenue}
                onChange={(e) => setTargetRevenue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#3B6B4C]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Monthly Ad Spend
              </span>
              <input
                type="number"
                min={0}
                step="100"
                value={adSpend}
                onChange={(e) => setAdSpend(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                Monthly Ad Sales
              </span>
              <input
                type="number"
                min={0}
                step="100"
                value={adRevenue}
                onChange={(e) => setAdRevenue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CFC2AC] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#2F4F42]"
              />
            </label>
          </div>

          <p className="text-xs text-[#7C6D5E]">
            The new store starts with standard Amazon/eBay baseline numbers you can customize right away in the 4 Gears tab.
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2D8C7]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#5C4E41] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
