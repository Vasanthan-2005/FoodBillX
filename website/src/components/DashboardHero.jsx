import React from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, Receipt, Flame, TrendingUp, Clock, Sparkles } from 'lucide-react';
import { BiryaniHero3D } from './BiryaniHero3D';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const DashboardHero = ({
  analytics,
  settings,
  onOpenPos,
  onOpenOrders,
}) => {
  const kpis = analytics?.kpis || {};
  const businessName = settings?.businessName || 'Honeymoon Briyani';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="hb-hero-surface rounded-3xl p-5 sm:p-7 mb-7 overflow-hidden relative"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Command Summary */}
        <div className="lg:col-span-7 space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/12 border border-orange-500/30 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
            <Sparkles className="w-3.5 h-3.5 text-[#F97316]" />
            Culinary POS & Intelligence Suite
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#FAF3E0] leading-tight">
              {businessName}
              <span className="block text-base sm:text-lg font-medium text-amber-400/90 mt-1">
                Live Dum Kitchen & Counter Billing Command
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-stone-400 mt-2 max-w-xl leading-relaxed">
              Real-time revenue telemetry, counter billing, inventory availability, and expense control synchronized across counter devices.
            </p>
          </div>

          {/* Real Live Kitchen Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-black/35 border border-amber-500/15 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                Today Sales
              </div>
              <p className="font-display text-lg font-bold text-[#FAF3E0] tabular-nums mt-1">
                {formatCurrency(kpis.todayRevenue || 0)}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {formatNumber(kpis.todayOrderCount || 0)} bills today
              </p>
            </div>

            <div className="rounded-2xl bg-black/35 border border-amber-500/15 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                This Month
              </div>
              <p className="font-display text-lg font-bold text-[#FAF3E0] tabular-nums mt-1">
                {formatCurrency(kpis.monthRevenue || 0)}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {formatNumber(kpis.monthOrderCount || 0)} orders
              </p>
            </div>

            <div className="rounded-2xl bg-black/35 border border-amber-500/15 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Pending Bills
              </div>
              <p className="font-display text-lg font-bold text-amber-300 tabular-nums mt-1">
                {formatNumber(kpis.pendingBillsCount || 0)}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {formatCurrency(kpis.pendingBillsAmount || 0)} due
              </p>
            </div>

            <div className="rounded-2xl bg-black/35 border border-amber-500/15 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
                Period Profit
              </div>
              <p
                className={`font-display text-lg font-bold tabular-nums mt-1 ${
                  (kpis.netProfit || 0) >= 0 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {formatCurrency(kpis.netProfit || 0)}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {kpis.profitMargin ?? 0}% margin
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenPos}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-sm font-semibold flex items-center gap-2 shadow-lg shadow-orange-950/60 transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              Open POS Terminal
            </button>
            <button
              type="button"
              onClick={onOpenOrders}
              className="px-4 py-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-800 border border-amber-500/20 text-[#FAF3E0] text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <Receipt className="w-4 h-4 text-amber-400" />
              Manage Orders ({formatNumber(kpis.ordersCount || 0)})
            </button>
          </div>
        </div>

        {/* Right 3D Biryani Handi Showcase */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          <div className="w-full h-[260px] sm:h-[310px] rounded-2xl bg-gradient-to-b from-black/25 to-black/50 border border-amber-500/15 relative overflow-hidden">
            <BiryaniHero3D className="w-full h-full" />
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/55 backdrop-blur-md border border-amber-500/15 text-[11px]">
              <span className="text-amber-300 font-semibold">Signature Saffron Dum Handi</span>
              <span className="text-stone-400">Move pointer to inspect</span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
