import React from 'react';
import { Flame } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const TopSellingItems = ({ topSellingItems = [] }) => {
  const topList = (topSellingItems || []).slice(0, 6);
  const maxQty = topList.length > 0 ? Math.max(...topList.map((i) => i.qtySold || 0), 1) : 1;

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#F97316]" />
          Best-Selling Dishes
        </h3>
        <p className="text-xs text-stone-400 mt-0.5">Highest kitchen volume & revenue</p>
      </div>

      {topList.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-xs text-stone-500">
          No dish sales recorded for this timeframe.
        </div>
      ) : (
        <div className="space-y-3.5">
          {topList.map((item, idx) => {
            const pct = Math.round(((item.qtySold || 0) / maxQty) * 100);
            return (
              <div key={`${item.name}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#FAF3E0] truncate">
                    <span className="text-amber-400 mr-1.5 tabular-nums">#{idx + 1}</span>
                    {item.name}
                  </span>
                  <span className="text-stone-400 tabular-nums shrink-0">
                    <span className="text-amber-300 font-semibold">{formatNumber(item.qtySold)}</span>
                    {' · '}
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-stone-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#FBBF24]"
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
