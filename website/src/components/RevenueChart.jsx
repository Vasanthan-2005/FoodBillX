import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { formatCompactCurrency, formatCurrency, formatNumber } from '../utils/formatters';

export const RevenueChart = ({ dailyTrend = [] }) => {
  const [chartType, setChartType] = useState('area'); // 'area' | 'bar'

  const chartData = useMemo(
    () =>
      (dailyTrend || []).map((row) => ({
        label: row.label || row.date,
        revenue: Number(row.revenue) || 0,
        expenses: Number(row.expenses) || 0,
        profit: Number(row.profit) || 0,
        orders: Number(row.orders) || 0,
      })),
    [dailyTrend]
  );

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#F97316]" />
            Revenue vs Expenses Trajectory
          </h3>
          <p className="text-xs text-stone-400 mt-0.5">
            Sales velocity, operating expenses & profit margin across selected dates
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0A09] border border-stone-800">
          <button
            type="button"
            onClick={() => setChartType('area')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              chartType === 'area' ? 'bg-[#EA580C] text-[#FAF3E0]' : 'text-stone-400 hover:text-white'
            }`}
          >
            Trend
          </button>
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
              chartType === 'bar' ? 'bg-[#EA580C] text-[#FAF3E0]' : 'text-stone-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Compare
          </button>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-[270px] flex items-center justify-center text-xs text-stone-500">
          No revenue trend records available for this timeframe.
        </div>
      ) : (
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="hbRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F97316" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="hbExpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245, 180, 97, 0.08)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                  tickFormatter={(v) => formatCompactCurrency(v)}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0]?.payload;
                    return (
                      <div className="p-3 rounded-xl bg-[#161310] border border-amber-500/30 shadow-xl text-xs space-y-1">
                        <p className="font-bold text-[#FAF3E0] mb-1">{label}</p>
                        <p className="text-amber-300 tabular-nums">
                          Revenue: <span className="font-bold">{formatCurrency(row.revenue)}</span> ({formatNumber(row.orders)} bills)
                        </p>
                        <p className="text-rose-400 tabular-nums">
                          Expenses: <span className="font-bold">{formatCurrency(row.expenses)}</span>
                        </p>
                        <p className="text-emerald-300 tabular-nums border-t border-stone-800 pt-1">
                          Net: <span className="font-bold">{formatCurrency(row.profit)}</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#F97316"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#hbRevGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#F43F5E"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#hbExpGrad)"
                />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245, 180, 97, 0.08)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                  tickFormatter={(v) => formatCompactCurrency(v)}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  formatter={(value, name) => [formatCurrency(value), name]}
                  contentStyle={{
                    backgroundColor: '#161310',
                    borderColor: 'rgba(245,180,97,0.3)',
                    borderRadius: 12,
                    color: '#FAF3E0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#F97316" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
