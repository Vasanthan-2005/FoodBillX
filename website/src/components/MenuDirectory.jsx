import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, UtensilsCrossed, CheckCircle2, XCircle } from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const MenuDirectory = () => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [vegFilter, setVegFilter] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: reportsService.getMenu,
    staleTime: 10000,
  });

  const categories = data?.categories || [];
  const items = data?.items || [];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'ALL') {
        const catId = item.category ? String(item.category) : '';
        if (catId !== selectedCategory && item.categoryName !== selectedCategory) {
          return false;
        }
      }
      if (vegFilter === 'VEG' && !item.isVeg) return false;
      if (vegFilter === 'NONVEG' && item.isVeg) return false;
      if (q) {
        return (
          (item.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.categoryName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCategory, vegFilter, search]);

  const availableCount = items.filter((i) => i.isAvailable !== false).length;

  return (
    <section className="mb-10">
      <div className="app-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-orange-600" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Menu Catalog ({formatNumber(items.length)} dishes)
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatNumber(availableCount)} available in stock across {formatNumber(categories.length)} categories
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search menu dishes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-orange-500 w-56"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'VEG', label: 'Veg' },
                { id: 'NONVEG', label: 'Non-Veg' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVegFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    vegFilter === opt.id
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-5">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-orange-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(String(cat._id))}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  selectedCategory === String(cat._id)
                    ? 'bg-slate-900 text-white dark:bg-orange-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            No menu items synced matching this filter yet
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isAvail = item.isAvailable !== false;
              const effectivePrice = Math.max(0, (item.price || 0) - (item.discount || 0));
              return (
                <div
                  key={item._id}
                  className={`p-4 rounded-xl border transition-colors ${
                    isAvail
                      ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      : 'bg-slate-100/60 dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`mt-1 w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center shrink-0 ${
                          item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                        }`}
                        title={item.isVeg ? 'Veg' : 'Non-Veg'}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </h4>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {item.categoryName}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                        {formatCurrency(effectivePrice)}
                      </span>
                      {item.discount > 0 && (
                        <span className="text-[11px] line-through text-slate-400 block">
                          {formatCurrency(item.price)}
                        </span>
                      )}
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-2">
                      {item.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isAvail
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isAvail ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {isAvail ? 'Available' : 'Out of Stock'}
                    </span>
                    {item.discount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 font-semibold">
                        Save {formatCurrency(item.discount)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
