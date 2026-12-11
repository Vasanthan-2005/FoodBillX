import React from 'react';
import { Wallet, ArrowRight } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const ExpensesSummaryCard = ({
  expenseBreakdown = [],
  kpis = {},
  onOpenExpenses,
}) => {
  const totalExpenses = kpis.expensesTotal || 0;
  const monthlyBudget = kpis.monthlyBudget || 0;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, Math.round((totalExpenses / monthlyBudget) * 100)) : 0;
  const overBudget = monthlyBudget > 0 && totalExpenses > monthlyBudget;

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-rose-600" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Expense Breakdown
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Synced store expenses by category & monthly budget
          </p>
        </div>
        {onOpenExpenses && (
          <button
            type="button"
            onClick={onOpenExpenses}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 flex items-center gap-1 shrink-0"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {monthlyBudget > 0 && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 mb-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Monthly Budget Usage
            </span>
            <span
              className={`font-bold tabular-nums ${
                overBudget ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {formatCurrency(totalExpenses)} / {formatCurrency(monthlyBudget)} ({budgetPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                overBudget ? 'bg-rose-600' : budgetPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
        </div>
      )}

      {expenseBreakdown.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-slate-400 text-sm">
          <p>No expenses recorded for this period.</p>
          <span className="text-xs text-slate-400 mt-1">
            Expenses added on the mobile app sync here automatically.
          </span>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto max-h-64 pr-1">
          {expenseBreakdown.slice(0, 7).map((item) => {
            const pct = totalExpenses > 0 ? Math.round((item.total / totalExpenses) * 100) : 0;
            return (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {item.category}
                    </span>
                    <span className="text-slate-400 text-[11px] tabular-nums">
                      ({formatNumber(item.count)} {item.count === 1 ? 'bill' : 'bills'} • {pct}%)
                    </span>
                  </div>
                  <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {formatCurrency(item.total)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
