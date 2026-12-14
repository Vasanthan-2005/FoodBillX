import React from 'react';
import { motion } from 'framer-motion';
import {
  IndianRupee,
  ShoppingBag,
  Receipt,
  Wallet,
  TrendingUp,
  CheckCircle2,
  Clock,
  Users,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const OverviewCards = ({
  kpis = {},
  customerInsights = {},
  onOpenOrders,
  onOpenExpenses,
  onOpenCustomers,
}) => {
  const {
    revenue = 0,
    ordersCount = 0,
    completedOrdersCount = 0,
    periodPendingCount = 0,
    pendingBillsCount = 0,
    pendingBillsAmount = 0,
    aov = 0,
    expensesTotal = 0,
    expensesCount = 0,
    netProfit = 0,
    profitMargin = 0,
    totalDiscount = 0,
    totalServiceCharge = 0,
    itemsSoldTotal = 0,
    revenueGrowth = 0,
    ordersGrowth = 0,
    expensesGrowth = 0,
    avgDailyRevenue = 0,
    returningPercent = 0,
    loyaltyMembers = 0,
    totalCustomers = 0,
  } = kpis;

  const cards = [
    {
      title: 'Period Revenue',
      value: formatCurrency(revenue),
      sub: `Daily Avg: ${formatCurrency(avgDailyRevenue)}`,
      growth: revenueGrowth,
      icon: IndianRupee,
      accent: 'from-orange-500/20 to-amber-500/5 border-orange-500/30 text-[#F97316]',
      onClick: onOpenOrders,
    },
    {
      title: 'Completed vs Pending',
      value: `${formatNumber(completedOrdersCount)} / ${formatNumber(periodPendingCount)}`,
      sub: `Open Pending: ${formatNumber(pendingBillsCount)} (${formatCurrency(pendingBillsAmount)})`,
      icon: periodPendingCount > 0 ? Clock : CheckCircle2,
      accent:
        periodPendingCount > 0
          ? 'from-amber-500/20 to-amber-500/5 border-amber-500/30 text-amber-400'
          : 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30 text-emerald-400',
      onClick: onOpenOrders,
    },
    {
      title: 'Orders & Quantity',
      value: formatNumber(ordersCount),
      sub: `${formatNumber(itemsSoldTotal)} dishes served • Avg ${formatCurrency(aov)}`,
      growth: ordersGrowth,
      icon: ShoppingBag,
      accent: 'from-amber-500/20 to-orange-500/5 border-amber-500/30 text-amber-300',
      onClick: onOpenOrders,
    },
    {
      title: 'Total Expenses',
      value: formatCurrency(expensesTotal),
      sub: `${formatNumber(expensesCount)} recorded expense entries`,
      growth: expensesGrowth,
      invertGrowth: true,
      icon: Wallet,
      accent: 'from-rose-500/20 to-rose-500/5 border-rose-500/30 text-rose-400',
      onClick: onOpenExpenses,
    },
    {
      title: 'Net Operating Profit',
      value: formatCurrency(netProfit),
      sub: `${profitMargin}% margin • Discounts: ${formatCurrency(totalDiscount)}`,
      icon: TrendingUp,
      accent:
        netProfit >= 0
          ? 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30 text-emerald-400'
          : 'from-rose-500/20 to-rose-500/5 border-rose-500/30 text-rose-400',
      valueClass: netProfit >= 0 ? 'text-emerald-300' : 'text-rose-400',
      onClick: onOpenExpenses,
    },
    {
      title: 'Customer Retention',
      value: `${returningPercent}%`,
      sub: `${formatNumber(loyaltyMembers)} loyalty cards • ${formatNumber(totalCustomers || customerInsights.totalCustomers || 0)} guests`,
      icon: Users,
      accent: 'from-amber-400/20 to-yellow-500/5 border-amber-400/30 text-amber-300',
      onClick: onOpenCustomers,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const hasGrowth = typeof card.growth === 'number' && card.growth !== 0;
          const isPositive = card.invertGrowth ? card.growth < 0 : card.growth > 0;

          return (
            <motion.button
              key={card.title}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
              onClick={card.onClick}
              className="hb-card hb-card-hover text-left p-5 flex flex-col justify-between group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
                  {card.title}
                </span>
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <p className={`font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${card.valueClass || 'text-[#FAF3E0]'}`}>
                    {card.value}
                  </p>
                  {hasGrowth && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                        isPositive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                      }`}
                    >
                      {card.growth > 0 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {Math.abs(card.growth)}%
                    </span>
                  )}
                </div>

                <p className="text-xs text-stone-400 mt-1.5 truncate group-hover:text-stone-300 transition-colors">
                  {card.sub}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {totalServiceCharge > 0 && (
        <div className="px-4 py-2 rounded-xl bg-[#141210] border border-amber-500/15 flex items-center justify-between text-xs text-stone-400">
          <span className="flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-amber-400" />
            Collected Service Charges (Period)
          </span>
          <span className="font-semibold text-amber-300 tabular-nums">
            {formatCurrency(totalServiceCharge)}
          </span>
        </div>
      )}
    </div>
  );
};
