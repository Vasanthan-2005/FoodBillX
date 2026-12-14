import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const METHOD_META = [
  { key: 'cash', name: 'Cash', color: '#F97316' },
  { key: 'upi', name: 'UPI', color: '#FBBF24' },
  { key: 'card', name: 'Card', color: '#10B981' },
  { key: 'wallet', name: 'Wallet', color: '#A855F7' },
];

export const PaymentBreakdown = ({ paymentBreakdown = {} }) => {
  const raw = METHOD_META.map((m) => ({
    ...m,
    value: Number(paymentBreakdown?.[m.key]) || 0,
  })).filter((m) => m.value > 0);

  const total = raw.reduce((acc, item) => acc + item.value, 0);

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#FBBF24]" />
          Payment Channels
        </h3>
        <p className="text-xs text-stone-400 mt-0.5">Settlement split across modes</p>
      </div>

      {total === 0 ? (
        <div className="flex-1 min-h-[210px] flex items-center justify-center text-xs text-stone-500">
          No payments recorded in this period.
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between">
          <div className="h-[175px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={raw}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={4}
                  stroke="none"
                >
                  {raw.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: '#161310',
                    borderColor: 'rgba(245,180,97,0.3)',
                    borderRadius: 12,
                    color: '#FAF3E0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] uppercase tracking-wider text-stone-400">Total</span>
              <span className="font-display text-sm font-bold text-[#FAF3E0] tabular-nums">
                {formatCurrency(total)}
              </span>
            </div>
          </div>

          <div className="space-y-2 mt-3">
            {METHOD_META.map((m) => {
              const val = Number(paymentBreakdown?.[m.key]) || 0;
              const pct = total > 0 ? Math.round((val / total) * 100) : 0;
              return (
                <div key={m.key} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-stone-300 font-medium">{m.name}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-[#FAF3E0] font-semibold">{formatCurrency(val)}</span>
                    <span className="text-stone-500 w-9 text-right">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
