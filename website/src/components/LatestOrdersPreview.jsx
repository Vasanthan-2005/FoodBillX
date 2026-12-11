import React from 'react';
import { Clock, Receipt, ArrowRight } from 'lucide-react';
import {
  formatCurrency,
  formatDateOnly,
  formatTimeOnly,
} from '../utils/formatters';

export const LatestOrdersPreview = ({ recentOrders = [], onOpenAllOrders }) => {
  const preview = recentOrders.slice(0, 6);

  return (
    <div className="app-card p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-600" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Latest Bills & Order Timings
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Exact billing time recorded on POS
          </p>
        </div>
        {onOpenAllOrders && (
          <button
            type="button"
            onClick={onOpenAllOrders}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 flex items-center gap-1 shrink-0"
          >
            <span>All orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {preview.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-slate-400 text-sm">
          No bills recorded for this period
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {preview.map((order) => (
            <div
              key={order._id || order.id || order.orderNumber}
              onClick={onOpenAllOrders}
              className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl px-2 -mx-2 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                    {order.orderNumber}
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {order.customerName || 'Walk-in Customer'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {formatTimeOnly(order.createdAt)}
                  </span>
                  <span>•</span>
                  <span>{formatDateOnly(order.createdAt)}</span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums block">
                  {formatCurrency(order.grandTotal)}
                </span>
                <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {order.paymentMethod || 'cash'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
