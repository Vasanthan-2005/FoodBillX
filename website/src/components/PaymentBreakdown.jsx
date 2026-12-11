import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { CreditCard, Wallet, Banknote, Smartphone } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

const COLOR_MAP = {
  UPI: '#0ea5e9',
  Cash: '#10b981',
  Card: '#8b5cf6',
  Wallet: '#f59e0b',
};

export const PaymentBreakdown = ({ paymentBreakdown = {} }) => {
  const data = [
    { name: 'UPI', value: paymentBreakdown.upi || 0, icon: Smartphone },
    { name: 'Cash', value: paymentBreakdown.cash || 0, icon: Banknote },
    { name: 'Card', value: paymentBreakdown.card || 0, icon: CreditCard },
    { name: 'Wallet', value: paymentBreakdown.wallet || 0, icon: Wallet },
  ].filter((item) => item.value > 0);

  const totalPayment = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="mb-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-emerald-600" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Payment Methods
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Revenue breakdown by payment type
        </p>
      </div>

      <div className="relative h-44 w-full my-1">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm text-center">
            No payment data recorded in this period
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={COLOR_MAP[entry.name] || '#64748b'} stroke="none" />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [formatCurrency(val), 'Collected']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Collected</span>
              <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                {formatCompactCurrency(totalPayment)}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="space-y-2.5 mt-auto pt-2">
        {data.map((item) => {
          const Icon = item.icon;
          const pct = totalPayment > 0 ? Math.round((item.value / totalPayment) * 100) : 0;
          const color = COLOR_MAP[item.name] || '#64748b';

          return (
            <div key={item.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${color}18`, color }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {item.name}
                  </span>
                  <span className="text-slate-400 tabular-nums">({pct}%)</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(item.value)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
