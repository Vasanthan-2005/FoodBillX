import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Wallet,
  Search,
  Trash2,
  AlertTriangle,
  FileSpreadsheet,
  Calendar,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { exportExpensesToExcel } from '../utils/exportHelpers';
import { formatCurrency, formatDateOnly, formatNumber } from '../utils/formatters';

export const ExpensesPage = ({ filterParams = {}, analytics = {} }) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [page, setPage] = useState(1);
  const [confirmDeleteExp, setConfirmDeleteExp] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', filterParams, selectedCategory, search, page],
    queryFn: () =>
      reportsService.getExpenses({
        ...filterParams,
        category: selectedCategory,
        search,
        page,
        limit: 20,
      }),
    staleTime: 5000,
  });

  const deleteMutation = useMutation({
    mutationFn: (expenseId) => reportsService.deleteExpense(expenseId),
    onSuccess: () => {
      setConfirmDeleteExp(null);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
    },
  });

  const expenses = data?.expenses || analytics?.recentExpenses || [];
  const totalAmount = data?.totalAmount ?? analytics?.kpis?.expensesTotal ?? 0;
  const totalCount = data?.total ?? expenses.length;
  const totalPages = data?.totalPages || 1;
  const monthlyBudget = analytics?.kpis?.monthlyBudget || 0;

  const categoryNames = Array.from(
    new Set([
      ...(data?.categories || []).map((c) => c.name).filter(Boolean),
      ...(analytics?.expenseBreakdown || []).map((b) => b.category).filter(Boolean),
    ])
  );

  return (
    <section className="space-y-6 mb-10">
      {/* Top Expense Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="app-card p-5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Period Total Expenses
          </span>
          <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-1 block">
            {formatCurrency(totalAmount)}
          </span>
          <span className="text-xs text-slate-400 mt-1 block">
            Across {formatNumber(totalCount)} recorded bills
          </span>
        </div>

        <div className="app-card p-5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Top Expense Category
          </span>
          <span className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 block truncate">
            {analytics?.expenseBreakdown?.[0]?.category || 'None yet'}
          </span>
          <span className="text-xs text-slate-400 mt-1 block tabular-nums">
            {analytics?.expenseBreakdown?.[0]
              ? `${formatCurrency(analytics.expenseBreakdown[0].total)} spent`
              : 'Synced from mobile Expense Tracker'}
          </span>
        </div>

        <div className="app-card p-5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            Monthly Expense Budget
          </span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1 block">
            {monthlyBudget > 0 ? formatCurrency(monthlyBudget) : 'Not set'}
          </span>
          <span className="text-xs text-slate-400 mt-1 block">
            {monthlyBudget > 0
              ? totalAmount > monthlyBudget
                ? `Over by ${formatCurrency(totalAmount - monthlyBudget)}`
                : `${formatCurrency(monthlyBudget - totalAmount)} remaining`
              : 'Set budget in mobile Expenses tab'}
          </span>
        </div>
      </div>

      {/* Expense Ledger Card */}
      <div className="app-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-rose-600" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Expense Ledger ({formatNumber(totalCount)})
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              All store expenses entered in the app upload here automatically for tracking & backups
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title, category or notes..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-orange-500 w-56"
              />
            </div>

            <button
              type="button"
              onClick={() => exportExpensesToExcel(expenses)}
              disabled={expenses.length === 0}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        {categoryNames.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Categories
            </button>
            {categoryNames.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 uppercase font-semibold text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading synced expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                    No expense entries found for this filter
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr
                    key={exp._id || exp.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDateOnly(exp.date || exp.createdAt)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {exp.title || exp.category}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {exp.category || 'Miscellaneous'}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate text-slate-500 dark:text-slate-400">
                      {exp.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {exp._id && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteExp(exp)}
                          disabled={deleteMutation.isPending}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/60 dark:hover:bg-rose-600 dark:text-rose-400 transition-colors"
                          title="Delete Expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 text-xs text-slate-500 dark:text-slate-400">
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

      {confirmDeleteExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="app-card w-full max-w-sm p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  Delete "{confirmDeleteExp.title}"?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This permanently removes the {formatCurrency(confirmDeleteExp.amount)} expense from cloud analytics.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteExp(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(confirmDeleteExp._id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
