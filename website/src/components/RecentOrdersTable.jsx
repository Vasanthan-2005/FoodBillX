import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Receipt,
  Eye,
  Trash2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Printer,
  Lock,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import {
  formatCurrency,
  formatDateOnly,
  formatNumber,
  formatTimeOnly,
} from '../utils/formatters';

export const RecentOrdersTable = ({
  filterParams = {},
  settings = {},
  fallbackOrders = [],
  isAdmin = true,
  onOpenReceipt,
  onRequireAdmin,
}) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PAID' | 'PENDING'
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['orders', filterParams, searchTerm, paymentFilter, statusFilter, currentPage],
    queryFn: () =>
      reportsService.getOrders({
        ...filterParams,
        search: searchTerm,
        paymentMethod: paymentFilter,
        paymentStatus: statusFilter,
        page: currentPage,
        limit: 15,
      }),
    staleTime: 5000,
  });

  const markPaidMutation = useMutation({
    mutationFn: (orderId) =>
      reportsService.updateOrder(orderId, { paymentStatus: 'paid' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (orderId) => reportsService.deleteOrder(orderId),
    onSuccess: () => {
      setConfirmDeleteOrder(null);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
    },
  });

  const orders = data?.orders || (statusFilter === 'ALL' && !searchTerm ? fallbackOrders : []);
  const totalPages = data?.totalPages || 1;
  const totalOrders = data?.total ?? orders.length;

  return (
    <div className="hb-card p-5 sm:p-6 mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#F97316]" />
            <h2 className="font-display text-lg font-bold text-[#FAF3E0]">
              Orders, Pending Bills & Timings ({formatNumber(totalOrders)})
            </h2>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">
            Exact IST checkout times. Click any bill to view thermal receipt or settle pending balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search bill #, guest or phone..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-[#0B0A09] border border-stone-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500 w-56 sm:w-64"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#0B0A09] border border-stone-800 p-1 rounded-xl">
            {['ALL', 'PAID', 'PENDING'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  statusFilter === st
                    ? st === 'PENDING'
                      ? 'bg-amber-600 text-white'
                      : 'bg-[#EA580C] text-white'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {st === 'ALL' ? 'All Bills' : st === 'PAID' ? 'Paid' : 'Pending'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#0B0A09] border border-stone-800 p-1 rounded-xl">
            {['ALL', 'CASH', 'UPI', 'CARD', 'WALLET'].map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => {
                  setPaymentFilter(pm);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  paymentFilter === pm
                    ? 'bg-orange-500/25 border border-orange-500/40 text-amber-200'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-800 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              <th className="py-3 pr-3">Bill #</th>
              <th className="py-3 px-3">Date & IST Time</th>
              <th className="py-3 px-3">Customer</th>
              <th className="py-3 px-3">Items</th>
              <th className="py-3 px-3">Payment</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Amount</th>
              <th className="py-3 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/70 text-xs">
            {isLoading && orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-stone-500">
                  Loading order history...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-stone-500">
                  No bills matched the selected filters.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const isPending = (order.paymentStatus || '').toLowerCase() === 'pending';
                const itemCount = (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0);
                return (
                  <tr
                    key={order._id || order.orderNumber}
                    className="hover:bg-stone-900/50 transition-colors"
                  >
                    <td className="py-3 pr-3 font-bold text-amber-400 tabular-nums whitespace-nowrap">
                      #{order.orderNumber}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-stone-200 font-medium tabular-nums">
                        <Clock className="w-3 h-3 text-stone-500" />
                        <span>{formatTimeOnly(order.createdAt)}</span>
                      </div>
                      <span className="text-[11px] text-stone-500 block">
                        {formatDateOnly(order.createdAt)}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[180px]">
                      <p className="font-semibold text-[#FAF3E0] truncate">
                        {order.customerName || 'Walk-in Customer'}
                      </p>
                      {order.customerPhone && (
                        <p className="text-[11px] text-stone-500 tabular-nums truncate">
                          {order.customerPhone}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-stone-300 tabular-nums whitespace-nowrap">
                      {formatNumber(itemCount)} items
                    </td>
                    <td className="py-3 px-3 uppercase font-semibold text-stone-300 whitespace-nowrap">
                      {order.paymentMethod || 'cash'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <Clock className="w-3 h-3" />
                          Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Paid
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#FAF3E0] tabular-nums whitespace-nowrap">
                      {formatCurrency(order.grandTotal)}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isPending && (
                          <button
                            type="button"
                            disabled={markPaidMutation.isPending}
                            onClick={() => markPaidMutation.mutate(order._id)}
                            className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold"
                            title="Settle pending balance"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenReceipt?.(order)}
                          className="p-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-amber-300"
                          title="View & Print Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReceipt?.(order)}
                          className="p-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300"
                          title="Inspect details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            isAdmin
                              ? setConfirmDeleteOrder(order)
                              : onRequireAdmin?.('Deleting Orders')
                          }
                          className="p-1.5 rounded-lg bg-stone-900 hover:bg-rose-950/60 border border-stone-800 hover:border-rose-500/40 text-rose-400"
                          title={isAdmin ? 'Delete bill permanently' : 'Admin unlock required to delete'}
                        >
                          {isAdmin ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-stone-800 text-xs text-stone-400">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-[#0B0A09] border border-stone-800 hover:bg-stone-800 disabled:opacity-40 text-stone-200"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg bg-[#0B0A09] border border-stone-800 hover:bg-stone-800 disabled:opacity-40 text-stone-200"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h4 className="font-display font-bold text-sm text-[#FAF3E0]">
                  Delete Bill #{confirmDeleteOrder.orderNumber}?
                </h4>
                <p className="text-xs text-stone-400 mt-0.5">
                  This removes the order ({formatCurrency(confirmDeleteOrder.grandTotal)}) from revenue and reverses customer visit totals.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(null)}
                className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(confirmDeleteOrder._id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
