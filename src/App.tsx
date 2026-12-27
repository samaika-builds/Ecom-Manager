import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Download,
  Menu,
  Package,
  Sliders,
  Store,
  Upload,
  X,
} from 'lucide-react';
import type {
  ActionItem,
  ActionPriority,
  AppView,
  CurrencyCode,
  GearKey,
  GearSnapshot,
  ProductSku,
  StoreConfig,
} from './types';
import {
  computeGearScoreFromInputs,
  GEAR_DEFINITIONS,
  generateSmartSuggestions,
  getOverallMetrics,
} from './lib/optimizer';
import {
  buildSampleStore,
  DEFAULT_GEAR_INPUTS,
} from './lib/sampleData';
import {
  exportWorkspaceBackup,
  loadWorkspaceFromStorage,
  parseImportedBackup,
  saveWorkspaceToStorage,
} from './lib/localStore';
import {
  clamp,
  GEAR_INPUT_BOUNDS,
  MAX_SNAPSHOT_LABEL_LENGTH,
  MAX_STORE_NAME_LENGTH,
  sanitizeGearInputs,
  sanitizeId,
  sanitizeString,
} from './lib/validation';
import { OverviewView } from './components/OverviewView';
import { GearTunerView } from './components/GearTunerView';
import { ActionsView } from './components/ActionsView';
import { ProductsView } from './components/ProductsView';
import { HistoryView } from './components/HistoryView';
import { StoreSwitcher } from './components/StoreSwitcher';
import { AddStoreModal } from './components/AddStoreModal';

const NAV_ITEMS: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'gears', label: '4 Gears', icon: Sliders },
  { id: 'actions', label: 'Action Plan', icon: ClipboardList },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'history', label: 'History', icon: Camera },
];

export default function App() {
  // Load persisted workspace once from localStorage (falls back to 2 sample stores on first visit)
  const [initialWorkspace] = useState(() => loadWorkspaceFromStorage());

  // Active UI state
  const [view, setView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedGear, setSelectedGear] = useState<GearKey | null>(null);
  const [tuneGear, setTuneGear] = useState<GearKey>('listing');
  const [toast, setToast] = useState<string | null>(null);
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Multi-store workspace state (automatically persisted to localStorage)
  const [stores, setStores] = useState<StoreConfig[]>(initialWorkspace.stores);
  const [activeStoreId, setActiveStoreId] = useState<string>(initialWorkspace.activeStoreId);
  const [products, setProducts] = useState<ProductSku[]>(initialWorkspace.products);
  const [savedActions, setSavedActions] = useState<ActionItem[]>(initialWorkspace.actions);
  const [snapshots, setSnapshots] = useState<GearSnapshot[]>(initialWorkspace.snapshots);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Auto-save every change to localStorage
  useEffect(() => {
    saveWorkspaceToStorage({
      activeStoreId,
      stores,
      products,
      actions: savedActions,
      snapshots,
    });
  }, [activeStoreId, stores, products, savedActions, snapshots]);

  // Active store and store-scoped slices
  const store = useMemo(
    () => stores.find((s) => s.id === activeStoreId) || stores[0] || buildSampleStore('local'),
    [stores, activeStoreId]
  );

  const setStore = useCallback(
    (updated: StoreConfig | ((prev: StoreConfig) => StoreConfig)) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStoreId) return s;
          return typeof updated === 'function' ? updated(s) : updated;
        })
      );
    },
    [activeStoreId]
  );

  const storeProducts = useMemo(
    () => products.filter((p) => p.storeId === store.id),
    [products, store.id]
  );
  const storeActions = useMemo(
    () => savedActions.filter((a) => a.storeId === store.id),
    [savedActions, store.id]
  );
  const storeSnapshots = useMemo(
    () => snapshots.filter((s) => s.storeId === store.id),
    [snapshots, store.id]
  );

  // Suggestions derived dynamically from active store's 4-gear levels + SKU health
  const suggestedActions = useMemo(
    () => generateSmartSuggestions(store, storeProducts, storeActions),
    [store, storeProducts, storeActions]
  );

  // Add a new store
  const handleCreateStore = async (payload: {
    storeName: string;
    currency: CurrencyCode;
    monthlyRevenue: number;
    targetRevenue: number;
    avgOrderValue: number;
    adSpend: number;
    adRevenue: number;
  }) => {
    const slug = sanitizeId(payload.storeName.toLowerCase(), 48);
    const storeId = sanitizeId(`${slug}-${Date.now().toString(36)}`, 80);
    const baseInputs = { ...DEFAULT_GEAR_INPUTS };
    if (payload.adSpend > 0 && payload.adRevenue >= 0) {
      baseInputs.adRoas = Math.round(clamp(payload.adRevenue / payload.adSpend, 0, 50) * 10) / 10;
      baseInputs.adAcosPct =
        payload.adRevenue > 0
          ? Math.round(clamp((payload.adSpend / payload.adRevenue) * 100, 0, 500))
          : 0;
    }

    const newStore: StoreConfig = {
      id: storeId,
      ownerId: 'local',
      storeName: sanitizeString(payload.storeName, MAX_STORE_NAME_LENGTH),
      currency: payload.currency,
      monthlyRevenue: payload.monthlyRevenue,
      targetRevenue: payload.targetRevenue,
      conversionRate: baseInputs.listingConvRate,
      avgOrderValue: payload.avgOrderValue,
      adSpend: payload.adSpend,
      adRevenue: payload.adRevenue,
      listingScore: computeGearScoreFromInputs('listing', baseInputs),
      listingOptimum: 100,
      pricingScore: computeGearScoreFromInputs('pricing', baseInputs),
      pricingOptimum: 100,
      inventoryScore: computeGearScoreFromInputs('inventory', baseInputs),
      inventoryOptimum: 100,
      adsScore: computeGearScoreFromInputs('ads', baseInputs),
      adsOptimum: 100,
      gearInputs: baseInputs,
    };

    setStores((prev) => [...prev, newStore]);
    setActiveStoreId(storeId);
    setSelectedGear(null);
    showToast(`Added "${newStore.storeName}".`);
  };

  // Delete a store (only when more than 1 exists)
  const handleDeleteStore = (storeId: string) => {
    if (stores.length <= 1) return;
    const target = stores.find((s) => s.id === storeId);
    const remaining = stores.filter((s) => s.id !== storeId);

    setStores(remaining);
    setProducts((prev) => prev.filter((p) => p.storeId !== storeId));
    setSavedActions((prev) => prev.filter((a) => a.storeId !== storeId));
    setSnapshots((prev) => prev.filter((s) => s.storeId !== storeId));
    if (activeStoreId === storeId) {
      setActiveStoreId(remaining[0].id);
    }
    showToast(target ? `Deleted "${target.storeName}".` : 'Store deleted.');
  };

  const handleSelectStore = (storeId: string) => {
    setActiveStoreId(storeId);
    setSelectedGear(null);
  };

  // Save updated store settings & concrete 4-gear metrics
  const handleSaveStore = async (updated: StoreConfig) => {
    const cleanInputs = sanitizeGearInputs(updated.gearInputs);
    const cleanStore: StoreConfig = {
      ...updated,
      ownerId: 'local',
      storeName: sanitizeString(updated.storeName || 'My Store', MAX_STORE_NAME_LENGTH),
      monthlyRevenue: clamp(Number(updated.monthlyRevenue), 0, 1000000000),
      targetRevenue: clamp(Number(updated.targetRevenue), 0, 1000000000),
      conversionRate: clamp(Number(cleanInputs.listingConvRate), 0, 100),
      avgOrderValue: clamp(Number(updated.avgOrderValue), 0, 1000000),
      adSpend: clamp(Number(updated.adSpend), 0, 100000000),
      adRevenue: clamp(Number(updated.adRevenue), 0, 1000000000),
      listingScore: computeGearScoreFromInputs('listing', cleanInputs),
      listingOptimum: 100,
      pricingScore: computeGearScoreFromInputs('pricing', cleanInputs),
      pricingOptimum: 100,
      inventoryScore: computeGearScoreFromInputs('inventory', cleanInputs),
      inventoryOptimum: 100,
      adsScore: computeGearScoreFromInputs('ads', cleanInputs),
      adsOptimum: 100,
      gearInputs: cleanInputs,
    };

    setStore(cleanStore);
    showToast('Store numbers saved.');
  };

  // Mark an action Done and nudge the linked concrete metric toward its target
  const handleApplyAction = async (action: ActionItem) => {
    const def = GEAR_DEFINITIONS[action.gear];
    const nextInputs = { ...store.gearInputs };
    if (action.targetMetricKey && action.targetMetricDelta !== undefined) {
      const bounds = GEAR_INPUT_BOUNDS[action.targetMetricKey];
      const nextVal = clamp(
        nextInputs[action.targetMetricKey] + action.targetMetricDelta,
        bounds.min,
        bounds.max
      );
      nextInputs[action.targetMetricKey] = Math.round(nextVal * 10) / 10;
    }
    const liftedStore: StoreConfig = {
      ...store,
      conversionRate: nextInputs.listingConvRate,
      gearInputs: nextInputs,
      [`${action.gear}Score`]: computeGearScoreFromInputs(action.gear, nextInputs),
    };

    setStore(liftedStore);
    if (action.isSuggested) {
      setSavedActions((prev) => [
        {
          ...action,
          id: sanitizeId(`applied-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
          ownerId: 'local',
          status: 'applied',
          isSuggested: false,
        },
        ...prev,
      ]);
    } else {
      setSavedActions((prev) =>
        prev.map((a) => (a.id === action.id ? { ...a, status: 'applied' } : a))
      );
    }
    showToast(`Applied to ${def.label} gear.`);
  };

  const handleDismissAction = async (action: ActionItem) => {
    if (action.isSuggested) {
      setSavedActions((prev) => [
        {
          ...action,
          id: sanitizeId(`dismissed-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
          ownerId: 'local',
          status: 'dismissed',
          isSuggested: false,
        },
        ...prev,
      ]);
    } else {
      setSavedActions((prev) =>
        prev.map((a) => (a.id === action.id ? { ...a, status: 'dismissed' } : a))
      );
    }
    showToast('Action dismissed.');
  };

  const handleDeleteAction = async (action: ActionItem) => {
    setSavedActions((prev) => prev.filter((a) => a.id !== action.id));
    showToast('Action removed.');
  };

  const handleCreateAction = async (payload: {
    title: string;
    gear: GearKey;
    priority: ActionPriority;
    impactPoints: number;
    estRevenueLift: number;
    rationale: string;
  }) => {
    const id = sanitizeId(`act-${Date.now()}`);
    setSavedActions((prev) => [
      {
        id,
        ownerId: 'local',
        storeId: store.id,
        ...payload,
        status: 'open',
      },
      ...prev,
    ]);
    showToast('Action added to plan.');
  };

  const handleSaveProduct = async (
    data: Omit<ProductSku, 'id' | 'ownerId' | 'storeId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setProducts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...data } : p))
      );
      showToast('Product updated.');
    } else {
      const id = sanitizeId(`sku-${Date.now()}`);
      setProducts((prev) => [
        { id, ownerId: 'local', storeId: store.id, ...data },
        ...prev,
      ]);
      showToast('Product added.');
    }
  };

  const handleDeleteProduct = async (product: ProductSku) => {
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    showToast('Product removed.');
  };

  const handleCaptureSnapshot = async (rawLabel: string) => {
    const overall = getOverallMetrics(store);
    const id = sanitizeId(`snap-${Date.now()}`);
    const label = sanitizeString(rawLabel, MAX_SNAPSHOT_LABEL_LENGTH);
    const dateLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
    });

    const newSnap: GearSnapshot = {
      id,
      ownerId: 'local',
      storeId: store.id,
      label,
      overallScore: overall.overallCurrent,
      listingScore: store.listingScore,
      listingOptimum: store.listingOptimum,
      pricingScore: store.pricingScore,
      pricingOptimum: store.pricingOptimum,
      inventoryScore: store.inventoryScore,
      inventoryOptimum: store.inventoryOptimum,
      adsScore: store.adsScore,
      adsOptimum: store.adsOptimum,
      monthlyRevenue: store.monthlyRevenue,
      dateLabel,
    };

    setSnapshots((prev) => [...prev, newSnap]);
    showToast('Snapshot saved to history.');
  };

  const handleDeleteSnapshot = async (snap: GearSnapshot) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snap.id));
    showToast('Snapshot deleted.');
  };

  // Backup export / import handlers
  const handleExportBackup = () => {
    const filename = exportWorkspaceBackup({
      activeStoreId,
      stores,
      products,
      actions: savedActions,
      snapshots,
    });
    showToast(`Downloaded ${filename}`);
  };

  const handleTriggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseImportedBackup(text);
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      setStores(result.data.stores);
      setActiveStoreId(result.data.activeStoreId);
      setProducts(result.data.products);
      setSavedActions(result.data.actions);
      setSnapshots(result.data.snapshots);
      setSelectedGear(null);
      setMobileMenuOpen(false);
      showToast(
        `Restored ${result.data.stores.length} ${
          result.data.stores.length === 1 ? 'store' : 'stores'
        } from backup.`
      );
    } catch {
      showToast('Could not read backup file.');
    }
  };

  const openTuneFor = (gear: GearKey) => {
    setTuneGear(gear);
    setView('gears');
  };

  const pageTitle: Record<AppView, string> = {
    overview: 'Overview',
    gears: '4-Gear Tuning',
    actions: 'Action Plan',
    products: 'Products',
    history: 'History',
  };

  const openActionCount =
    suggestedActions.length + storeActions.filter((a) => a.status === 'open').length;

  return (
    <div className="min-h-screen bg-[#F4EFE7] flex">
      {/* Hidden JSON backup file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={(e) => void handleImportFile(e)}
        className="sr-only"
        aria-label="Import backup JSON file"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-[#FFFDF9] border-r border-[#E2D8C7] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#E2D8C7]">
          <Store className="w-5 h-5 text-[#2F4F42] shrink-0" />
          <span className="font-display font-bold text-base tracking-tight text-[#2B231D] whitespace-nowrap">
            Ecom Manager
          </span>
        </div>

        <div className="p-3 border-b border-[#E2D8C7]">
          <StoreSwitcher
            stores={stores}
            activeStoreId={store.id}
            onSelectStore={handleSelectStore}
            onOpenAddStore={() => setAddStoreOpen(true)}
            onDeleteStore={handleDeleteStore}
          />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#ECE5D8] text-[#2B231D]'
                    : 'text-[#5C4E41] hover:text-[#2B231D] hover:bg-[#FBF7F0]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </span>
                {id === 'actions' && openActionCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[#7C6D5E]">
                    {openActionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2D8C7] space-y-3">
          <div>
            <div className="text-xs font-medium text-[#2B231D] truncate">
              {stores.length} {stores.length === 1 ? 'Store' : 'Stores'}
            </div>
            <div className="text-[11px] text-[#7C6D5E] mt-0.5">
              Saved in this browser
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#E2D8C7] rounded-lg text-[#2B231D] hover:bg-[#F4EFE7] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={handleTriggerImport}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#E2D8C7] rounded-lg text-[#2B231D] hover:bg-[#F4EFE7] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Import</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2B231D]/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#FFFDF9] h-full flex flex-col border-r border-[#E2D8C7]">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2D8C7]">
              <span className="font-display font-bold text-base text-[#2B231D]">
                Ecom Manager
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1 text-[#7C6D5E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 border-b border-[#E2D8C7]">
              <StoreSwitcher
                stores={stores}
                activeStoreId={store.id}
                onSelectStore={(id) => {
                  handleSelectStore(id);
                  setMobileMenuOpen(false);
                }}
                onOpenAddStore={() => {
                  setMobileMenuOpen(false);
                  setAddStoreOpen(true);
                }}
                onDeleteStore={handleDeleteStore}
              />
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    setView(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg ${
                    view === id ? 'bg-[#ECE5D8] text-[#2B231D]' : 'text-[#5C4E41]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-[#E2D8C7] space-y-2.5">
              <div className="text-[11px] text-[#7C6D5E]">
                Saved in this browser
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#E2D8C7] rounded-lg text-[#2B231D] hover:bg-[#F4EFE7] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={handleTriggerImport}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#E2D8C7] rounded-lg text-[#2B231D] hover:bg-[#F4EFE7] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>Import</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row Top Header */}
        <header className="h-16 bg-[#FFFDF9] border-b border-[#E2D8C7] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-[#5C4E41] hover:text-[#2B231D] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#7C6D5E] hidden sm:inline truncate">
                {store.storeName}
              </span>
              <span className="text-[#CFC2AC] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-[#2B231D] whitespace-nowrap">
                {pageTitle[view]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                if (view === 'history') {
                  handleCaptureSnapshot(
                    `${new Date().toLocaleString('en-US', { month: 'short' })} ${new Date().getDate()} Check-in`
                  );
                } else {
                  setView('gears');
                }
              }}
              className="px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {view === 'history' ? 'Quick Snapshot' : 'Update Numbers'}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {view === 'overview' && (
            <OverviewView
              store={store}
              products={storeProducts}
              suggestions={suggestedActions}
              currency={store.currency}
              selectedGear={selectedGear}
              onSelectGear={setSelectedGear}
              onOpenTuneView={openTuneFor}
              onOpenActionsView={() => setView('actions')}
              onApplyAction={handleApplyAction}
              onDismissAction={handleDismissAction}
            />
          )}

          {view === 'gears' && (
            <GearTunerView
              store={store}
              activeGear={tuneGear}
              onChangeActiveGear={setTuneGear}
              onSaveStore={handleSaveStore}
              saving={false}
            />
          )}

          {view === 'actions' && (
            <ActionsView
              suggestedActions={suggestedActions}
              savedActions={storeActions}
              currency={store.currency}
              onApplyAction={handleApplyAction}
              onDismissAction={handleDismissAction}
              onDeleteAction={handleDeleteAction}
              onCreateAction={handleCreateAction}
            />
          )}

          {view === 'products' && (
            <ProductsView
              products={storeProducts}
              currency={store.currency}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {view === 'history' && (
            <HistoryView
              store={store}
              snapshots={storeSnapshots}
              currency={store.currency}
              onCaptureSnapshot={handleCaptureSnapshot}
              onDeleteSnapshot={handleDeleteSnapshot}
            />
          )}
        </main>
      </div>

      <AddStoreModal
        open={addStoreOpen}
        saving={false}
        onClose={() => setAddStoreOpen(false)}
        onCreate={handleCreateStore}
      />

      {/* Transient Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 bg-[#2F4F42] text-[#FFFDF9] text-xs font-medium rounded-lg shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-[#8FC4A0] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
