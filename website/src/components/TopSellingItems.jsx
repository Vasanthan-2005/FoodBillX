import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Flame, BarChart2, ListOrdered } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const TopSellingItems = ({ topSellingItems = [] }) => {
  const [viewMode, setViewMode] = useState('list');
  const maxQty = topSellingItems[0]?.qtySold || 1;

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-600" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Top Selling Dishes
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ranked by quantity ordered
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
              viewMode === 'chart'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Chart</span>
          </button>
        </div>
      </div>

      {topSellingItems.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-slate-400 text-sm">
          No dish sales recorded in this period
        </div>
      ) : viewMode === 'chart' ? (
        <div className="h-64 w-full mt-auto">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={topSellingItems.slice(0, 7)}
              margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
            >
              <XAxis type="number" stroke="#64748B" fontSize={11} axisLine={false} tickLine={false} />
              <YAxis
                dataKey="name"
                type="category"
                stroke="#475569"
                fontSize={11}
                width={100}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip formatter={(val) => [`${formatNumber(val)} portions`, 'Sold']} />
              <Bar dataKey="qtySold" radius={[0, 6, 6, 0]}>
                {topSellingItems.slice(0, 7).map((_, index) => (
                  <Cell key={`cell-${index}`} fill={index < 3 ? '#ea580c' : '#f59e0b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {topSellingItems.slice(0, 7).map((item, idx) => {
            const pct = Math.max(8, Math.round(((item.qtySold || 0) / maxQty) * 100));
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        idx === 0
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300'
                          : idx === 1
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span className="text-slate-400 text-[11px] tabular-nums shrink-0">
                      ({formatNumber(item.qtySold)}x)
                    </span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all duration-500"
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
