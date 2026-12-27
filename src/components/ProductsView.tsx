import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { CurrencyCode, ProductSku, ProductStatus } from '../types';
import { formatCurrency } from '../lib/optimizer';
import {
  clamp,
  isValidSkuFormat,
  MAX_CATEGORY_LENGTH,
  MAX_SKU_LENGTH,
  MAX_TITLE_LENGTH,
  sanitizeSku,
} from '../lib/validation';

interface ProductsViewProps {
  products: ProductSku[];
  currency: CurrencyCode;
  onSaveProduct: (
    data: Omit<ProductSku, 'id' | 'ownerId' | 'storeId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteProduct: (product: ProductSku) => Promise<void>;
}

const EMPTY_FORM = {
  sku: '',
  title: '',
  category: '',
  price: 49,
  cost: 18,
  stockQty: 100,
  dailySales: 2.5,
  adSpendMonthly: 500,
  adRevenueMonthly: 1800,
  listingQuality: 78,
  status: 'active' as ProductStatus,
};

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  currency,
  onSaveProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter]);

  const openCreate = () => {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p: ProductSku) => {
    setEditingId(p.id);
    setForm({
      sku: p.sku,
      title: p.title,
      category: p.category,
      price: p.price,
      cost: p.cost,
      stockQty: p.stockQty,
      dailySales: p.dailySales,
      adSpendMonthly: p.adSpendMonthly,
      adRevenueMonthly: p.adRevenueMonthly,
      listingQuality: p.listingQuality,
      status: p.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSku = sanitizeSku(form.sku);
    if (!isValidSkuFormat(cleanedSku)) {
      setFormError('SKU must use letters, numbers, dashes, or underscores (max 40 chars).');
      return;
    }
    if (!form.title.trim() || !form.category.trim()) {
      setFormError('Title and category are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await onSaveProduct(
        {
          sku: cleanedSku,
          title: form.title.trim().slice(0, MAX_TITLE_LENGTH),
          category: form.category.trim().slice(0, MAX_CATEGORY_LENGTH),
          price: clamp(Number(form.price), 0, 1000000),
          cost: clamp(Number(form.cost), 0, 1000000),
          stockQty: Math.round(clamp(Number(form.stockQty), 0, 10000000)),
          dailySales: clamp(Number(form.dailySales), 0, 1000000),
          adSpendMonthly: clamp(Number(form.adSpendMonthly), 0, 10000000),
          adRevenueMonthly: clamp(Number(form.adRevenueMonthly), 0, 100000000),
          listingQuality: Math.round(clamp(Number(form.listingQuality), 0, 100)),
          status: form.status,
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const statusText = (s: ProductStatus) =>
    s === 'active' ? 'Active' : s === 'low_stock' ? 'Low Stock' : 'Paused';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#2B231D]">SKU Catalog</h2>
          <p className="text-xs text-[#7C6D5E] mt-0.5">
            Track per-product Listing quality, Pricing margin, Inventory cover, and Ads ROAS.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by SKU, title, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFDF9] border border-[#E2D8C7] rounded-lg text-[#2B231D] focus:outline-none focus:border-[#355C70]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAE2D3] rounded-lg w-fit">
          {(['all', 'active', 'low_stock', 'paused'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#FFFDF9] text-[#2B231D] shadow-xs'
                  : 'text-[#5C4E41] hover:text-[#2B231D]'
              }`}
            >
              {st === 'all' ? 'All' : statusText(st)}
            </button>
          ))}
        </div>
      </div>

      {/* Dense Data Table */}
      <section className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#2B231D] mb-1">No products found</p>
            <p className="text-xs text-[#7C6D5E] mb-4">
              {products.length === 0
                ? 'Add your first product SKU to unlock item-level optimization alerts.'
                : 'Try clearing your search or status filter.'}
            </p>
            {products.length === 0 && (
              <button
                onClick={openCreate}
                className="px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] cursor-pointer"
              >
                Add First Product
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E2D8C7] bg-[#FBF7F0] text-[11px] font-semibold text-[#7C6D5E]">
                  <th className="py-3 px-5">Product / SKU</th>
                  <th className="py-3 px-3 text-right">Listing</th>
                  <th className="py-3 px-3 text-right">Price</th>
                  <th className="py-3 px-3 text-right">Margin</th>
                  <th className="py-3 px-3 text-right">Stock Cover</th>
                  <th className="py-3 px-3 text-right">Ad ROAS</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2D8C7] text-sm">
                {filtered.map((p) => {
                  const marginPct = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
                  const daysCover = p.dailySales > 0 ? Math.round(p.stockQty / p.dailySales) : null;
                  const roas = p.adSpendMonthly > 0 ? p.adRevenueMonthly / p.adSpendMonthly : null;

                  return (
                    <tr key={p.id} className="hover:bg-[#FBF7F0] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#2B231D]">{p.title}</div>
                        <div className="text-xs text-[#7C6D5E] mt-0.5">
                          <span className="font-mono">{p.sku}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{p.category}</span>
                        </div>
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono tabular-nums text-xs font-medium ${
                          p.listingQuality < 70 ? 'text-[#9A5D11]' : 'text-[#2B231D]'
                        }`}
                      >
                        {p.listingQuality}/100
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-[#2B231D]">
                        {formatCurrency(p.price, currency)}
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono tabular-nums text-xs font-medium ${
                          marginPct < 45 ? 'text-[#A13A32]' : 'text-[#3B6B4C]'
                        }`}
                      >
                        {marginPct}%
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono tabular-nums text-xs ${
                          daysCover !== null && daysCover < 14
                            ? 'text-[#A13A32] font-semibold'
                            : 'text-[#2B231D]'
                        }`}
                      >
                        {daysCover !== null ? `${daysCover}d (${p.stockQty})` : `${p.stockQty} units`}
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono tabular-nums text-xs ${
                          roas !== null && roas < 2.2
                            ? 'text-[#A13A32] font-semibold'
                            : 'text-[#2B231D]'
                        }`}
                      >
                        {roas !== null ? `${roas.toFixed(2)}x` : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#5C4E41] whitespace-nowrap">
                        <span
                          className={
                            p.status === 'low_stock'
                              ? 'text-[#9A5D11] font-medium'
                              : p.status === 'paused'
                                ? 'text-[#7C6D5E]'
                                : 'text-[#3B6B4C] font-medium'
                          }
                        >
                          {statusText(p.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.title}`}
                            className="p-1.5 text-[#7C6D5E] hover:text-[#2B231D] rounded-md hover:bg-[#ECE5D8] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteProduct(p)}
                            aria-label={`Delete ${p.title}`}
                            className="p-1.5 text-[#7C6D5E] hover:text-[#A13A32] rounded-md hover:bg-[#F5DFDC] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2B231D]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Product' : 'Add Product'}
        >
          <div className="bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#E2D8C7] flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#2B231D]">
                {editingId ? 'Edit Product SKU' : 'Add Product SKU'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-[#7C6D5E] hover:text-[#2B231D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-xs text-[#A13A32] bg-[#FBF0EE] border border-[#E6BFB9] rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">SKU Code</span>
                  <input
                    type="text"
                    required
                    maxLength={MAX_SKU_LENGTH}
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="NWH-MUG-01"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Category</span>
                  <input
                    type="text"
                    required
                    maxLength={MAX_CATEGORY_LENGTH}
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Drinkware"
                    className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Product Title</span>
                  <input
                    type="text"
                    required
                    maxLength={MAX_TITLE_LENGTH}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Insulated Ceramic Travel Mug"
                    className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Retail Price</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Unit Cost</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Stock Quantity</span>
                  <input
                    type="number"
                    min={0}
                    value={form.stockQty}
                    onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Avg. Daily Sales</span>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.dailySales}
                    onChange={(e) => setForm({ ...form, dailySales: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Ad Spend / Month</span>
                  <input
                    type="number"
                    min={0}
                    step="10"
                    value={form.adSpendMonthly}
                    onChange={(e) => setForm({ ...form, adSpendMonthly: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Ad Revenue / Month</span>
                  <input
                    type="number"
                    min={0}
                    step="10"
                    value={form.adRevenueMonthly}
                    onChange={(e) => setForm({ ...form, adRevenueMonthly: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">
                    Listing Quality (0–100)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.listingQuality}
                    onChange={(e) => setForm({ ...form, listingQuality: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#5C4E41] block mb-1">Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
                    className="w-full px-3 py-2 text-sm border border-[#E2D8C7] rounded-lg bg-[#FBF7F0] text-[#2B231D] focus:outline-none focus:border-[#355C70]"
                  >
                    <option value="active">Active</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="paused">Paused</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2D8C7]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-[#5C4E41] border border-[#E2D8C7] rounded-lg hover:text-[#2B231D] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
