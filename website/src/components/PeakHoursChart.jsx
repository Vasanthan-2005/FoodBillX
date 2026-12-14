import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Clock } from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const PeakHoursChart = ({ hourlyData = [] }) => {
  const activeHours = (hourlyData || []).filter((h) => (h.revenue || 0) > 0 || (h.count || 0) > 0);
  const peakSlot = activeHours.reduce(
    (best, cur) => ((cur.revenue || 0) > (best?.revenue || 0) ? cur : best),
    null
  );

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#FBBF24]" />
            Rush Hours (IST)
          </h3>
          <p className="text-xs text-stone-400 mt-0.5">
            {peakSlot
              ? `Peak service around ${peakSlot.hour} (${formatNumber(peakSlot.count)} bills)`
              : 'Hourly kitchen demand curve'}
          </p>
        </div>
      </div>

      {activeHours.length === 0 ? (
        <div className="flex-1 min-h-[190px] flex items-center justify-center text-xs text-stone-500">
          No hourly distribution data yet.
        </div>
      ) : (
        <div className="h-[205px] w-full mt-auto">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
              <XAxis
                dataKey="hour"
                tick={{ fill: '#A8A29E', fontSize: 10 }}
                interval={2}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#78716C', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload;
                  return (
                    <div className="p-2.5 rounded-xl bg-[#161310] border border-amber-500/30 text-xs shadow-xl">
                      <p className="font-bold text-[#FAF3E0]">{row.hour}</p>
                      <p className="text-amber-300 tabular-nums">{formatCurrency(row.revenue)}</p>
                      <p className="text-stone-400 tabular-nums">{formatNumber(row.count)} bills</p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="revenue" fill="#F97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
