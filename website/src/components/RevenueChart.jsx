import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatCompactCurrency, formatCurrency, formatNumber } from '../utils/formatters';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const profit = (data.revenue || 0) - (data.expenses || 0);
    return (
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg text-xs space-y-1.5">
        <p className="font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1">
          {data.label || label}
        </p>
        <div className="flex items-center justify-between gap-6 text-orange-600 dark:text-orange-400 font-semibold tabular-nums">
          <span>Sales:</span>
          <span>{formatCurrency(data.revenue || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
          <span>Expenses:</span>
          <span>{formatCurrency(data.expenses || 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 text-emerald-600 dark:text-emerald-400 font-bold tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800">
          <span>Net Profit:</span>
          <span>{formatCurrency(profit)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 text-slate-500 dark:text-slate-400 tabular-nums">
          <span>Orders:</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {formatNumber(data.orders || 0)}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export const RevenueChart = ({ dailyTrend = [] }) => {
  const totalRevenue = dailyTrend.reduce((sum, d) => sum + (d.revenue || 0), 0);
  const totalExpenses = dailyTrend.reduce((sum, d) => sum + (d.expenses || 0), 0);

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-orange-600" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Sales vs. Expenses Over Time
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare daily or monthly income against your recorded store expenses
          </p>
        </div>

        <div className="flex items-center gap-4 text-right tabular-nums">
          <div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              Sales
            </span>
            <span className="text-base font-extrabold text-orange-600 dark:text-orange-400">
              {formatCurrency(totalRevenue)}
            </span>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              Expenses
            </span>
            <span className="text-base font-extrabold text-rose-600 dark:text-rose-400">
              {formatCurrency(totalExpenses)}
            </span>
          </div>
        </div>
      </div>

      <div className="h-72 w-full mt-auto">
        {dailyTrend.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            No sales or expense entries for this period
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="salesFillGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ea580c" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#ea580c" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.18)" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatCompactCurrency(val).replace('₹', '')}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="expenses"
                name="Expenses"
                fill="#f43f5e"
                radius={[4, 4, 0, 0]}
                barSize={14}
                opacity={0.75}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Sales Revenue"
                stroke="#ea580c"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#salesFillGrad)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
