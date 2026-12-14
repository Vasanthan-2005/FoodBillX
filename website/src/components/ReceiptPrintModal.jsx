import React from 'react';
import { motion } from 'framer-motion';
import { Printer, X, CheckCircle2, Clock } from 'lucide-react';
import { formatCurrency, formatDateOnly, formatTimeOnly } from '../utils/formatters';

export const ReceiptPrintModal = ({
  order,
  settings,
  onClose,
  onMarkPaid,
  isUpdatingPayment = false,
}) => {
  if (!order) return null;

  const businessName = settings?.businessName || 'Honeymoon Briyani';
  const businessAddress = settings?.address || settings?.businessAddress || '';
  const businessPhone = settings?.phone || settings?.businessPhone || '';
  const invoiceFooter = settings?.invoiceFooter || 'Thank you for dining with Honeymoon Briyani!';
  const billDate = order.createdAt || order.updatedAt;
  const rawPaymentStatus = (order.paymentStatus || 'paid').toString();
  const isPending = rawPaymentStatus.toLowerCase() === 'pending';
  const paymentStatusLabel = isPending ? 'Pending' : 'Paid';
  const grandTotal = order.grandTotal ?? order.totalAmount ?? 0;
  const discountAmount = order.discountAmount ?? 0;
  const serviceCharge = order.serviceChargeAmount ?? order.serviceCharge ?? 0;
  const taxAmount = order.gstAmount ?? order.taxAmount ?? 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md hb-card overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header (Hidden on Print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-amber-500/15 bg-[#161310]">
          <div className="flex items-center gap-2">
            <span className="text-sm font-display font-bold text-[#FAF3E0]">
              Invoice #{order.orderNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isPending
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {paymentStatusLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Thermal Receipt Surface */}
        <div className="p-5 overflow-y-auto bg-[#0D0B0A]">
          <div className="print-only-receipt mx-auto max-w-[340px] rounded-xl bg-[#FAF3E0] text-[#1C1917] p-5 shadow-xl font-mono text-xs leading-relaxed">
            <div className="text-center border-b border-dashed border-stone-400 pb-3 mb-3">
              <h2 className="text-base font-bold uppercase tracking-wider text-stone-900">
                {businessName}
              </h2>
              {businessAddress && (
                <p className="text-[11px] text-stone-700 mt-0.5">{businessAddress}</p>
              )}
              {businessPhone && (
                <p className="text-[11px] text-stone-700">Ph: {businessPhone}</p>
              )}
            </div>

            <div className="space-y-1 border-b border-dashed border-stone-400 pb-2.5 mb-2.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-stone-600">Bill No:</span>
                <span className="font-bold">#{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Date & Time:</span>
                <span className="font-semibold">
                  {formatDateOnly(billDate)} • {formatTimeOnly(billDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Payment:</span>
                <span className="font-semibold uppercase">
                  {order.paymentMethod || 'cash'} ({paymentStatusLabel})
                </span>
              </div>
              {(order.customerName || order.customerPhone) && (
                <div className="flex justify-between">
                  <span className="text-stone-600">Guest:</span>
                  <span className="font-semibold text-right">
                    {order.customerName || 'Customer'}
                    {order.customerPhone ? ` (${order.customerPhone})` : ''}
                  </span>
                </div>
              )}
            </div>

            <table className="w-full text-[11px] border-b border-dashed border-stone-400 pb-2 mb-2.5">
              <thead>
                <tr className="border-b border-stone-300 text-stone-600 text-left">
                  <th className="py-1 font-semibold">Item</th>
                  <th className="py-1 font-semibold text-center">Qty</th>
                  <th className="py-1 font-semibold text-right">Amt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                {(order.items || []).map((item, idx) => {
                  const unitPrice = item.price ?? item.unitPrice ?? 0;
                  const lineTotal = item.subtotal ?? item.total ?? unitPrice * (item.quantity || 1);
                  return (
                    <tr key={`${item.menuItem || item.menuItemId || idx}`}>
                      <td className="py-1.5 pr-2">
                        <div className="font-semibold text-stone-900">{item.name}</div>
                        <div className="text-[10px] text-stone-600">
                          @{formatCurrency(unitPrice)}
                          {item.discount > 0 ? ` (-${formatCurrency(item.discount)})` : ''}
                        </div>
                      </td>
                      <td className="py-1.5 text-center align-top font-semibold tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-1.5 text-right align-top font-bold tabular-nums">
                        {formatCurrency(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="space-y-1 text-[11px] border-b border-dashed border-stone-400 pb-2.5 mb-3 tabular-nums">
              <div className="flex justify-between">
                <span className="text-stone-600">Subtotal</span>
                <span>{formatCurrency(order.subtotal ?? grandTotal)}</span>
              </div>
              {Number(discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Discount</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              {Number(serviceCharge) > 0 && (
                <div className="flex justify-between">
                  <span className="text-stone-600">Service Charge</span>
                  <span>{formatCurrency(serviceCharge)}</span>
                </div>
              )}
              {Number(taxAmount) > 0 && (
                <div className="flex justify-between">
                  <span className="text-stone-600">Tax</span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-stone-900 pt-1 border-t border-stone-300">
                <span>GRAND TOTAL</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            {order.notes && (
              <p className="text-[10px] text-stone-600 italic mb-2 text-center">
                Note: {order.notes}
              </p>
            )}

            <div className="text-center text-[10px] text-stone-700 pt-1">
              <p className="font-semibold">{invoiceFooter}</p>
            </div>
          </div>
        </div>

        {/* Footer Actions (Hidden on Print) */}
        <div className="no-print px-5 py-3.5 border-t border-amber-500/15 bg-[#161310] flex flex-wrap items-center justify-end gap-2.5">
          {isPending && onMarkPaid && (
            <button
              type="button"
              disabled={isUpdatingPayment}
              onClick={() => onMarkPaid(order)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {isUpdatingPayment ? (
                <Clock className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Mark Bill Paid
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center gap-1.5 shadow"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
