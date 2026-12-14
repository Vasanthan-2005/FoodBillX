import React from 'react';
import { Users, Crown, Award } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const CustomerInsights = ({ customerInsights = {} }) => {
  const {
    totalCustomers = 0,
    returningCustomers = 0,
    newCustomers = 0,
    loyaltyMembers = 0,
    returningPercent = 0,
    highestSpender = null,
    mostFrequent = null,
  } = customerInsights || {};

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col justify-between space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
          <Users className="w-4 h-4 text-amber-300" />
          Guest Loyalty Telemetry
        </h3>
        <p className="text-xs text-stone-400 mt-0.5">
          {formatNumber(loyaltyMembers)} registered loyalty card holders
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 rounded-xl bg-[#0B0A09] border border-stone-800/90">
          <p className="text-[11px] text-stone-400">Repeat Guests</p>
          <p className="font-display text-lg font-bold text-amber-300 tabular-nums mt-0.5">
            {returningPercent}%
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            {formatNumber(returningCustomers)} of {formatNumber(totalCustomers)}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#0B0A09] border border-stone-800/90">
          <p className="text-[11px] text-stone-400">New Guests</p>
          <p className="font-display text-lg font-bold text-[#FAF3E0] tabular-nums mt-0.5">
            {formatNumber(newCustomers)}
          </p>
          <p className="text-[11px] text-stone-500">Single-visit records</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {highestSpender && (
          <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-amber-300/80">Top Patron</p>
                <p className="text-xs font-semibold text-[#FAF3E0] truncate">{highestSpender.name}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">
              {formatCurrency(highestSpender.amount)}
            </span>
          </div>
        )}

        {mostFrequent && (
          <div className="p-3 rounded-xl bg-[#0B0A09] border border-stone-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-[#F97316] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-stone-400">Most Frequent</p>
                <p className="text-xs font-semibold text-[#FAF3E0] truncate">{mostFrequent.name}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#FAF3E0] tabular-nums shrink-0">
              {formatNumber(mostFrequent.visits)} visits
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
