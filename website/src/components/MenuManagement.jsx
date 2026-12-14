import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  UtensilsCrossed,
  Plus,
  Search,
  Edit3,
  Trash2,
  FolderKanban,
  CheckCircle2,
  XCircle,
  X,
  Lock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { formatCurrency } from '../utils/formatters';

export const MenuManagement = ({ isAdmin = true, onRequireAdmin }) => {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState('items'); // 'items' | 'categories'
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Item Modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    category: '',
    price: '',
    discount: '0',
    gstPercentage: '0',
    image: '',
    description: '',
    isVeg: false,
    isAvailable: true,
    sortOrder: '0',
  });

  // Category Modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', sortOrder: '0', isActive: true });
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: reportsService.getMenu,
    staleTime: 10000,
  });

  const categories = data?.categories || [];
  const items = data?.items || [];

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategoryId !== 'ALL') {
        const cid = item.category?._id || item.category || '';
        if (cid.toString() !== selectedCategoryId) return false;
      }
      if (q && !(item.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, selectedCategoryId, searchTerm]);

  const invalidateMenu = () => {
    queryClient.invalidateQueries({ queryKey: ['menu'] });
    queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
  };

  const saveItemMutation = useMutation({
    mutationFn: (payload) =>
      editingItem
        ? reportsService.updateMenuItem(editingItem._id, payload)
        : reportsService.createMenuItem(payload),
    onSuccess: () => {
      invalidateMenu();
      setItemModalOpen(false);
      setEditingItem(null);
    },
    onError: (err) => setFormError(err.message || 'Could not save dish'),
  });

  const toggleAvailMutation = useMutation({
    mutationFn: (id) => reportsService.toggleMenuItemAvailability(id),
    onSuccess: invalidateMenu,
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id) => reportsService.deleteMenuItem(id),
    onSuccess: invalidateMenu,
  });

  const saveCatMutation = useMutation({
    mutationFn: (payload) =>
      editingCat
        ? reportsService.updateCategory(editingCat._id, payload)
        : reportsService.createCategory(payload),
    onSuccess: () => {
      invalidateMenu();
      setCatModalOpen(false);
      setEditingCat(null);
    },
    onError: (err) => setFormError(err.message || 'Could not save category'),
  });

  const deleteCatMutation = useMutation({
    mutationFn: (id) => reportsService.deleteCategory(id),
    onSuccess: invalidateMenu,
  });

  const openAddItem = () => {
    if (!isAdmin) return onRequireAdmin?.('Menu & Categories Editing');
    setFormError('');
    setEditingItem(null);
    setItemForm({
      name: '',
      category: categories[0]?._id || '',
      price: '',
      discount: '0',
      gstPercentage: '0',
      image: '',
      description: '',
      isVeg: false,
      isAvailable: true,
      sortOrder: '0',
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    if (!isAdmin) return onRequireAdmin?.('Menu & Categories Editing');
    setFormError('');
    setEditingItem(item);
    setItemForm({
      name: item.name || '',
      category: item.category?._id || item.category || '',
      price: String(item.price ?? ''),
      discount: String(item.discount ?? 0),
      gstPercentage: String(item.gstPercentage ?? 0),
      image: item.image || '',
      description: item.description || '',
      isVeg: Boolean(item.isVeg),
      isAvailable: item.isAvailable !== false,
      sortOrder: String(item.sortOrder ?? 0),
    });
    setItemModalOpen(true);
  };

  const openAddCategory = () => {
    if (!isAdmin) return onRequireAdmin?.('Menu & Categories Editing');
    setFormError('');
    setEditingCat(null);
    setCatForm({ name: '', sortOrder: '0', isActive: true });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    if (!isAdmin) return onRequireAdmin?.('Menu & Categories Editing');
    setFormError('');
    setEditingCat(cat);
    setCatForm({
      name: cat.name || '',
      sortOrder: String(cat.sortOrder ?? 0),
      isActive: cat.isActive !== false,
    });
    setCatModalOpen(true);
  };

  const submitItem = (e) => {
    e.preventDefault();
    setFormError('');
    saveItemMutation.mutate({
      ...itemForm,
      price: Number(itemForm.price) || 0,
      discount: Number(itemForm.discount) || 0,
      gstPercentage: Number(itemForm.gstPercentage) || 0,
      sortOrder: Number(itemForm.sortOrder) || 0,
      category: itemForm.category || null,
    });
  };

  const submitCategory = (e) => {
    e.preventDefault();
    setFormError('');
    saveCatMutation.mutate({
      name: catForm.name.trim(),
      sortOrder: Number(catForm.sortOrder) || 0,
      isActive: catForm.isActive,
    });
  };

  return (
    <div className="space-y-5 mb-10">
      {/* Header & Controls */}
      <div className="hb-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#FAF3E0] flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-[#F97316]" />
            Menu Catalog & Kitchen Stock ({items.length} dishes · {categories.length} categories)
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Changes sync automatically to POS terminals and mobile counters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-xl bg-[#0B0A09] border border-stone-800">
            <button
              type="button"
              onClick={() => setSubTab('items')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                subTab === 'items' ? 'bg-[#EA580C] text-[#FAF3E0]' : 'text-stone-400 hover:text-white'
              }`}
            >
              Dishes ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('categories')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                subTab === 'categories' ? 'bg-[#EA580C] text-[#FAF3E0]' : 'text-stone-400 hover:text-white'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              Categories ({categories.length})
            </button>
          </div>

          <button
            type="button"
            onClick={subTab === 'items' ? openAddItem : openAddCategory}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center gap-1.5 shadow"
          >
            {isAdmin ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
            {subTab === 'items' ? 'Add Dish' : 'Add Category'}
          </button>
        </div>
      </div>

      {subTab === 'items' ? (
        <div className="space-y-4">
          {/* Search + Category Pills */}
          <div className="hb-card p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search dish name..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  selectedCategoryId === 'ALL'
                    ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                    : 'bg-[#0B0A09] border-stone-800 text-stone-400'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setSelectedCategoryId(c._id.toString())}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    selectedCategoryId === c._id.toString()
                      ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                      : 'bg-[#0B0A09] border-stone-800 text-stone-400'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="hb-card p-10 text-center text-xs text-stone-400">Loading menu catalog...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item._id}
                  className={`hb-card p-4 flex flex-col justify-between gap-3 ${
                    item.isAvailable === false ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover border border-amber-500/20 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-orange-500/12 border border-orange-500/25 flex items-center justify-center shrink-0">
                        <UtensilsCrossed className="w-5 h-5 text-amber-400" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            item.isVeg ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                        <h3 className="text-sm font-bold text-[#FAF3E0] truncate">{item.name}</h3>
                      </div>
                      <p className="text-[11px] text-stone-400 truncate mt-0.5">
                        {item.categoryName || 'Uncategorized'}
                      </p>
                      <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                        <span className="font-display text-base font-bold text-amber-300">
                          {formatCurrency(item.price)}
                        </span>
                        {Number(item.discount) > 0 && (
                          <span className="text-[11px] text-emerald-400">
                            -{formatCurrency(item.discount)} off
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-800/80">
                    <button
                      type="button"
                      onClick={() =>
                        isAdmin
                          ? toggleAvailMutation.mutate(item._id)
                          : onRequireAdmin?.('Toggling Dish Stock')
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border ${
                        item.isAvailable !== false
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {item.isAvailable !== false ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> In Stock
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" /> Out of Stock
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditItem(item)}
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-stone-300"
                        title="Edit dish"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isAdmin
                            ? window.confirm(`Delete "${item.name}"?`) && deleteItemMutation.mutate(item._id)
                            : onRequireAdmin?.('Deleting Dish')
                        }
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-rose-950/60 border border-stone-800 text-rose-400"
                        title="Delete dish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const count = items.filter((i) => (i.category?._id || i.category) === cat._id).length;
            return (
              <div key={cat._id} className="hb-card p-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-[#FAF3E0] truncate">{cat.name}</h3>
                  <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
                    {count} dishes • Order #{cat.sortOrder ?? 0}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-stone-300"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      isAdmin
                        ? window.confirm(`Delete category "${cat.name}"?`) && deleteCatMutation.mutate(cat._id)
                        : onRequireAdmin?.('Deleting Category')
                    }
                    className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-rose-950/60 border border-stone-800 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dish Modal */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                {editingItem ? 'Edit Dish' : 'Add New Menu Dish'}
              </h3>
              <button type="button" onClick={() => setItemModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={submitItem} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Dish Name *</label>
                  <input
                    type="text"
                    required
                    value={itemForm.name}
                    onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Mutton Dum Biryani"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                  />
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Category</label>
                  <select
                    value={itemForm.category}
                    onChange={(e) => setItemForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={itemForm.price}
                    onChange={(e) => setItemForm((p) => ({ ...p, price: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Item Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={itemForm.discount}
                    onChange={(e) => setItemForm((p) => ({ ...p, discount: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={itemForm.sortOrder}
                    onChange={(e) => setItemForm((p) => ({ ...p, sortOrder: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Food Image URL (optional)</label>
                <input
                  type="url"
                  value={itemForm.image}
                  onChange={(e) => setItemForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.isVeg}
                    onChange={(e) => setItemForm((p) => ({ ...p, isVeg: e.target.checked }))}
                    className="rounded border-stone-700 bg-[#0B0A09] text-emerald-500"
                  />
                  Vegetarian Dish
                </label>
                <label className="flex items-center gap-2 text-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.isAvailable}
                    onChange={(e) => setItemForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                    className="rounded border-stone-700 bg-[#0B0A09] text-orange-500"
                  />
                  Currently In Stock
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveItemMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] font-semibold flex items-center gap-1.5"
                >
                  {saveItemMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Dish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                {editingCat ? 'Edit Category' : 'Add Food Category'}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={submitCategory} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Dum Briyani, Starters..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">Display Order</label>
                <input
                  type="number"
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveCatMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] font-semibold"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
