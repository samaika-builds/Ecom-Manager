import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Plus, Store, Trash2 } from 'lucide-react';
import type { StoreConfig } from '../types';
import { formatCurrency, getOverallMetrics } from '../lib/optimizer';

interface StoreSwitcherProps {
  stores: StoreConfig[];
  activeStoreId: string;
  onSelectStore: (storeId: string) => void;
  onOpenAddStore: () => void;
  onDeleteStore?: (storeId: string) => void;
  compact?: boolean;
}

export const StoreSwitcher: React.FC<StoreSwitcherProps> = ({
  stores,
  activeStoreId,
  onSelectStore,
  onOpenAddStore,
  onDeleteStore,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const activeStore = stores.find((s) => s.id === activeStoreId) || stores[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (!activeStore) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 rounded-lg border border-[#E2D8C7] bg-[#FBF7F0] hover:border-[#CFC2AC] transition-colors cursor-pointer text-left ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3 py-2.5 text-sm'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Store className="w-3.5 h-3.5 text-[#2F4F42] shrink-0" />
          <span className="font-medium text-[#2B231D] truncate">
            {activeStore.storeName}
          </span>
        </span>
        <ChevronsUpDown className="w-3.5 h-3.5 text-[#7C6D5E] shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select store"
          className={`absolute z-40 mt-1.5 bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl shadow-lg overflow-hidden ${
            compact ? 'right-0 w-72' : 'left-0 right-0 min-w-[232px]'
          }`}
        >
          <div className="px-3 py-2 border-b border-[#E2D8C7] text-[11px] font-medium text-[#7C6D5E]">
            Your Stores ({stores.length})
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-[#ECE5D8]">
            {stores.map((s) => {
              const isSelected = s.id === activeStore.id;
              const overall = getOverallMetrics(s);
              const confirming = confirmDeleteId === s.id;

              return (
                <div
                  key={s.id}
                  className={`px-3 py-2.5 transition-colors ${
                    isSelected ? 'bg-[#FBF7F0]' : 'hover:bg-[#FBF7F0]'
                  }`}
                >
                  {confirming ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#A13A32] font-medium truncate">
                        Delete store?
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteStore?.(s.id);
                            setConfirmDeleteId(null);
                            setOpen(false);
                          }}
                          className="px-2 py-1 rounded bg-[#A13A32] text-[#FFFDF9] font-medium cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded border border-[#E2D8C7] text-[#5C4E41] cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectStore(s.id);
                          setOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#2B231D] truncate">
                            {s.storeName}
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#3B6B4C] shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[#7C6D5E] mt-0.5">
                          {formatCurrency(s.monthlyRevenue, s.currency)}/mo · {overall.overallCurrent}% health
                        </div>
                      </button>

                      {onDeleteStore && stores.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Delete ${s.storeName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(s.id);
                          }}
                          className="p-1 text-[#9A8B7A] hover:text-[#A13A32] rounded hover:bg-[#F5DFDC] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenAddStore();
            }}
            className="w-full px-3 py-2.5 border-t border-[#E2D8C7] flex items-center gap-2 text-xs font-semibold text-[#2F4F42] hover:bg-[#EEF5F0] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Store</span>
          </button>
        </div>
      )}
    </div>
  );
};
