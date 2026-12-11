import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';
import { Clock } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg text-xs space-y-1">
        <p className="font-bold text-slate-900 dark:text-white">{data.hour}</p>
        <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300 tabular-nums">
          <span>Orders:</span>
          <span className="font-bold text-slate-900 dark:text-white">{formatNumber(data.count)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
          <span>Sales:</span>
          <span>{formatCurrency(data.revenue)}</span>
        </div>
      </div>
    );
  }
  return null;
};

export const PeakHoursChart = ({ hourlyData = [] }) => {
  const peak = hourlyData.reduce(
    (max, item) => (item.count > max.count ? item : max),
    { count: 0, hour: 'N/A' }
  );

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Busiest Hours
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Orders distributed across store hours
          </p>
        </div>
        {peak.count > 0 && (
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 text-[11px] font-bold tabular-nums shrink-0">
            Peak: {peak.hour} ({formatNumber(peak.count)})
          </span>
        )}
      </div>

      <div className="h-64 w-full mt-auto">
        {hourlyData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            No hourly order data in this period
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyData} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
              <XAxis
                dataKey="hour"
                stroke="#64748B"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                interval={2}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                {hourlyData.map((entry) => (
                  <Cell
                    key={entry.hour}
                    fill={entry.hour === peak.hour ? '#ea580c' : '#38bdf8'}
                    opacity={entry.count > 0 ? 0.9 : 0.25}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
