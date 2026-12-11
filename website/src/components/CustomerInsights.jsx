import React from 'react';
import { Users, Crown, HeartHandshake } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const CustomerInsights = ({ customerInsights = {} }) => {
  const {
    newCustomers = 0,
    returningCustomers = 0,
    returningPercent = 0,
    highestSpender = null,
    mostFrequent = null,
  } = customerInsights;

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-teal-600" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Customer Highlights
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Repeat visitors and top regular customers
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 my-auto">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            First-Time Guests
          </span>
          <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5 block">
            {formatNumber(newCustomers)}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 block">
            Repeat Guests
          </span>
          <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5 block">
            {formatNumber(returningCustomers)} ({returningPercent}%)
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900 col-span-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 block">
              Top Spender
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate block">
              {highestSpender?.name || 'No customer yet'}
            </span>
          </div>
          <div className="text-right shrink-0 flex items-center gap-2">
            <span className="text-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
              {formatCurrency(highestSpender?.amount || 0)}
            </span>
            <Crown className="w-4 h-4 text-amber-600" />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900 col-span-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 block">
              Most Frequent Visitor
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate block">
              {mostFrequent?.name || 'No customer yet'}
            </span>
          </div>
          <div className="text-right shrink-0 flex items-center gap-2">
            <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
              {formatNumber(mostFrequent?.visits || 0)} visits
            </span>
            <HeartHandshake className="w-4 h-4 text-indigo-600" />
          </div>
        </div>
      </div>
    </div>
  );
};
