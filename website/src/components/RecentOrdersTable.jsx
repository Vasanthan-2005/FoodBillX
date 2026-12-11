import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Receipt, Eye, Trash2, AlertTriangle, Clock } from 'lucide-react';
import { reportsService } from '../services/reportsService';
import {
  formatCurrency,
  formatDate,
  formatDateOnly,
  formatNumber,
  formatTimeOnly,
} from '../utils/formatters';

export const RecentOrdersTable = ({ filterParams = {}, settings = {}, fallbackOrders = [] }) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const shopName = settings?.businessName || 'HMB Bills';

  const { data } = useQuery({
    queryKey: ['orders', filterParams, searchTerm, paymentFilter, currentPage],
    queryFn: () =>
      reportsService.getOrders({
        ...filterParams,
        search: searchTerm,
        paymentMethod: paymentFilter,
        page: currentPage,
        limit: 15,
      }),
    staleTime: 5000,
  });

  const deleteMutation = useMutation({
    mutationFn: (orderId) => reportsService.deleteOrder(orderId),
    onSuccess: () => {
      setSelectedOrder(null);
      setConfirmDeleteOrder(null);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
    },
  });

  const orders = data?.orders || fallbackOrders;
  const totalPages = data?.totalPages || 1;
  const totalOrders = data?.total ?? orders.length;

  return (
    <div className="app-card p-6 mb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Orders & Bill Timings ({formatNumber(totalOrders)})
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every bill displays exact checkout time and date. Click any row to open full receipt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search bill #, customer or phone..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-orange-500 w-60"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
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
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
          <thead className="bg-slate-50 dark:bg-slate-800/80 uppercase font-semibold text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Bill No</th>
              <th className="py-3 px-4">Order Time & Date</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Items Ordered</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Total Amount</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                  No orders found for the current filters
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr
                  key={order._id || order.id || order.orderNumber}
                  onClick={() => setSelectedOrder(order)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-bold text-orange-600 dark:text-orange-400 tabular-nums whitespace-nowrap">
                    {order.orderNumber}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span>{formatTimeOnly(order.createdAt)}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block pl-5">
                      {formatDateOnly(order.createdAt)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {order.customerName || 'Walk-in Customer'}
                    </span>
                    {order.customerPhone && (
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {order.customerPhone}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 max-w-xs truncate text-slate-600 dark:text-slate-400">
                    {(order.items || [])
                      .map((i) => `${i.name} ×${i.quantity}`)
                      .join(', ')}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 uppercase">
                      {order.paymentMethod || 'cash'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(order.grandTotal)}
                  </td>
                  <td
                    className="py-3 px-4 text-center whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-orange-600 hover:text-white dark:bg-slate-800 dark:hover:bg-orange-600 text-slate-700 dark:text-slate-200 transition-colors inline-flex items-center gap-1 font-semibold text-[11px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {order._id && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOrder(order)}
                          disabled={deleteMutation.isPending}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/60 dark:hover:bg-rose-600 dark:text-rose-400 transition-colors"
                          title="Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-white font-semibold"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-white font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Bill Receipt Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="app-card w-full max-w-md p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-orange-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Bill {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-center py-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <h4 className="font-display font-extrabold text-slate-900 dark:text-white text-base">
                {shopName}
              </h4>
              <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 mt-0.5 flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatDate(selectedOrder.createdAt)}</span>
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {selectedOrder.customerName || 'Walk-in Customer'}
                </span>
              </div>
              {selectedOrder.customerPhone && (
                <div className="flex justify-between">
                  <span>Phone:</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedOrder.customerPhone}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Payment Mode:</span>
                <span className="font-bold text-slate-900 dark:text-white uppercase">
                  {selectedOrder.paymentMethod || 'cash'}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-slate-100 dark:border-slate-800 py-3 space-y-2 text-xs">
              <span className="font-semibold text-slate-400 block uppercase tracking-wider text-[10px]">
                Items Ordered
              </span>
              {(selectedOrder.items || []).map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-slate-900 dark:text-white">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-bold tabular-nums">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal:</span>
                <span>{formatCurrency(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount:</span>
                  <span>- {formatCurrency(selectedOrder.discountAmount)}</span>
                </div>
              )}
              {selectedOrder.serviceChargeAmount > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Service Charge:</span>
                  <span>+ {formatCurrency(selectedOrder.serviceChargeAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Grand Total:</span>
                <span className="text-orange-600 dark:text-orange-400 text-lg">
                  {formatCurrency(selectedOrder.grandTotal)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              {selectedOrder._id && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOrder(selectedOrder)}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Order</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="app-card w-full max-w-sm p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  Delete Bill {confirmDeleteOrder.orderNumber}?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This removes the order permanently and updates customer visit & spend totals.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(confirmDeleteOrder._id || confirmDeleteOrder.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
