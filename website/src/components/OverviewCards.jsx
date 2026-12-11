import React from 'react';
import {
  IndianRupee,
  Wallet,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Receipt,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import { formatCompactCurrency, formatCurrency, formatNumber } from '../utils/formatters';

export const OverviewCards = ({
  kpis = {},
  customerInsights = {},
  onOpenExpenses,
  onOpenOrders,
  onOpenCustomers,
}) => {
  const {
    revenue = 0,
    ordersCount = 0,
    aov = 0,
    expensesTotal = 0,
    expensesCount = 0,
    netProfit = 0,
    profitMargin = 0,
    itemsSoldTotal = 0,
    revenueGrowth = 0,
    ordersGrowth = 0,
    expensesGrowth = 0,
    avgDailyRevenue = 0,
    returningPercent = 0,
    loyaltyMembers = 0,
    totalCustomers = 0,
  } = kpis;

  const returningCustomers = customerInsights?.returningCustomers || 0;
  const isProfitPositive = netProfit >= 0;

  const cards = [
    {
      title: 'Total Sales',
      value: formatCurrency(revenue),
      helper: avgDailyRevenue > 0 ? `Avg ${formatCompactCurrency(avgDailyRevenue)} per day` : 'Gross bill revenue collected',
      icon: IndianRupee,
      iconBg: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
      trend: revenueGrowth,
      trendInvert: false,
      badge: 'Gross Sales',
      onClick: onOpenOrders,
    },
    {
      title: 'Total Expenses',
      value: formatCurrency(expensesTotal),
      helper: `${formatNumber(expensesCount)} expense ${expensesCount === 1 ? 'entry' : 'entries'} recorded`,
      icon: Wallet,
      iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      trend: expensesGrowth,
      trendInvert: true,
      badge: 'Costs',
      onClick: onOpenExpenses,
    },
    {
      title: 'Net Profit',
      value: formatCurrency(netProfit),
      helper: 'Sales minus store expenses',
      icon: TrendingUp,
      iconBg: isProfitPositive
        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
        : 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      customBadge: `${profitMargin}% margin`,
      customBadgeClass: isProfitPositive
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    },
    {
      title: 'Orders Completed',
      value: formatNumber(ordersCount),
      helper: itemsSoldTotal > 0 ? `${formatNumber(itemsSoldTotal)} dishes sold` : 'Verified bills',
      icon: ShoppingBag,
      iconBg: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
      trend: ordersGrowth,
      trendInvert: false,
      badge: 'Bills',
      onClick: onOpenOrders,
    },
    {
      title: 'Average Bill Value',
      value: formatCurrency(aov),
      helper: 'Average amount spent per order',
      icon: Receipt,
      iconBg: 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
      badge: 'Per Order',
    },
    {
      title: 'Repeat Customers',
      value: `${returningPercent}%`,
      helper: `${formatNumber(returningCustomers)} returning • ${formatNumber(loyaltyMembers)} loyalty cards`,
      icon: Users,
      iconBg: 'bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
      badge: `${formatNumber(totalCustomers)} saved`,
      onClick: onOpenCustomers,
    },
  ];

  return (
    <section className="mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const hasTrend = card.trend !== null && card.trend !== undefined && card.trend !== 0;
          const positiveMove = card.trend > 0;
          const goodTrend = card.trendInvert ? !positiveMove : positiveMove;

          return (
            <div
              key={card.title}
              onClick={card.onClick}
              className={`app-card app-card-hover p-5 flex flex-col justify-between ${
                card.onClick ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    {card.title}
                    {card.onClick && <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />}
                  </span>
                </div>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 flex-wrap mb-1.5">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                  {card.value}
                </span>

                {card.customBadge ? (
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${card.customBadgeClass}`}
                  >
                    {card.customBadge}
                  </span>
                ) : hasTrend ? (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border tabular-nums ${
                      goodTrend
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                    }`}
                  >
                    {positiveMove ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {positiveMove ? '+' : ''}
                    {card.trend}% vs prior
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {card.badge}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">{card.helper}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
