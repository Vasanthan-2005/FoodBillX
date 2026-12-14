import React from 'react';
import { Wallet, ArrowRight } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const ExpensesSummaryCard = ({
  expenseBreakdown = [],
  kpis = {},
  onOpenExpenses,
}) => {
  const expensesTotal = Number(kpis.expensesTotal) || 0;
  const monthlyBudget = Number(kpis.monthlyBudget) || 0;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, Math.round((expensesTotal / monthlyBudget) * 100)) : 0;

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
              <Wallet className="w-4 h-4 text-rose-400" />
              Expense Categories & Budget
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Outflows: <span className="text-rose-300 font-semibold tabular-nums">{formatCurrency(expensesTotal)}</span>
              {monthlyBudget > 0 && (
                <span> / Budget {formatCurrency(monthlyBudget)} ({budgetPct}%)</span>
              )}
            </p>
          </div>
          {onOpenExpenses && (
            <button
              type="button"
              onClick={onOpenExpenses}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 shrink-0"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {monthlyBudget > 0 && (
          <div className="mb-4">
            <div className="h-2 rounded-full bg-stone-900 overflow-hidden border border-stone-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetPct >= 90 ? 'bg-rose-500' : budgetPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>
        )}

        {expenseBreakdown.length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-500">
            No expenses logged during this period.
          </div>
        ) : (
          <div className="space-y-3">
            {expenseBreakdown.slice(0, 5).map((cat) => {
              const pct = expensesTotal > 0 ? Math.round((cat.total / expensesTotal) * 100) : 0;
              return (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-200 truncate">{cat.category}</span>
                    <span className="text-stone-400 tabular-nums shrink-0 ml-2">
                      <span className="text-[#FAF3E0] font-semibold">{formatCurrency(cat.total)}</span>
                      {' · '}
                      {formatNumber(cat.count)}x ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-stone-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
