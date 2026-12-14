import React from 'react';
import { Clock, Receipt, ArrowRight } from 'lucide-react';
import {
  formatCurrency,
  formatDateOnly,
  formatTimeOnly,
} from '../utils/formatters';

export const LatestOrdersPreview = ({ recentOrders = [], onOpenAllOrders, onSelectOrder }) => {
  const preview = recentOrders.slice(0, 6);

  return (
    <div className="hb-card p-5 sm:p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#FAF3E0] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#F97316]" />
            Latest Bills & Order Timings
          </h3>
          <p className="text-xs text-stone-400 mt-0.5">
            Exact IST billing timestamps • Tap any bill for receipt
          </p>
        </div>
        {onOpenAllOrders && (
          <button
            type="button"
            onClick={onOpenAllOrders}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 shrink-0"
          >
            <span>All orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {preview.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-stone-500 text-xs">
          No bills recorded for this period
        </div>
      ) : (
        <div className="divide-y divide-stone-800/80">
          {preview.map((order) => {
            const isPending = (order.paymentStatus || '').toLowerCase() === 'pending';
            return (
              <div
                key={order._id || order.id || order.orderNumber}
                onClick={() => (onSelectOrder ? onSelectOrder(order) : onOpenAllOrders?.())}
                className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-stone-900/70 rounded-xl px-2.5 -mx-2.5 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-amber-400 tabular-nums">
                      #{order.orderNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#FAF3E0] truncate">
                      {order.customerName || 'Walk-in Customer'}
                    </span>
                    {isPending && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-stone-400 mt-0.5 tabular-nums">
                    <Clock className="w-3 h-3 text-stone-500 shrink-0" />
                    <span className="font-semibold text-stone-300">
                      {formatTimeOnly(order.createdAt)}
                    </span>
                    <span>•</span>
                    <span>{formatDateOnly(order.createdAt)}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-[#FAF3E0] tabular-nums block">
                    {formatCurrency(order.grandTotal)}
                  </span>
                  <span className="text-[10px] font-semibold uppercase text-stone-400">
                    {order.paymentMethod || 'cash'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
