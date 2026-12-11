import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Users, Award, Phone, Star } from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const CustomersDirectory = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search, page],
    queryFn: () => reportsService.getCustomers({ search, page, limit: 30 }),
    staleTime: 10000,
  });

  const customers = data?.customers || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;

  return (
    <section className="mb-10">
      <div className="app-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-600" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Customer Directory ({formatNumber(total)})
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Registered customers, visit counts, lifetime spend, and loyalty rewards
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, phone or card #..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-orange-500 w-64"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            No matching customers synced to cloud yet
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customers.map((c) => (
              <div
                key={c._id || c.id || c.phone}
                className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3 hover:border-orange-300 dark:hover:border-orange-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 font-bold flex items-center justify-center shrink-0">
                      {(c.name || 'C').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {c.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums">
                        <Phone className="w-3 h-3" />
                        <span>{c.phone || 'No phone'}</span>
                      </p>
                    </div>
                  </div>
                  {c.loyaltyCardNumber && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                      <Award className="w-3 h-3" />
                      {c.loyaltyCardNumber}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-center tabular-nums">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Visits</span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {formatNumber(c.totalVisits || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Total Spent</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(c.totalSpent || 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Points</span>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center justify-center gap-0.5">
                      <Star className="w-3 h-3" />
                      {formatNumber(c.loyaltyPoints || 0)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-5 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-white font-semibold"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-white font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
