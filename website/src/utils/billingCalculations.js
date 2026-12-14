/**
 * Exact billing calculation engine matching the FoodBillX / Honeymoon Briyani
 * mobile POS rules (discounts, service charge, tax, rounding, and line subtotals).
 */
export function calculateBillSummary(
  cartItems = [],
  { manualDiscount = 0, serviceChargePct = 0, taxPct = 0 } = {}
) {
  let subtotal = 0;
  let itemDiscounts = 0;
  let totalItemCount = 0;

  const computedItems = cartItems.map((entry) => {
    const price = Math.max(0, Number(entry.price) || 0);
    const quantity = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    const unitDiscount = Math.max(0, Number(entry.discount) || 0);
    const lineGross = price * quantity;
    const lineDiscount = Math.min(lineGross, unitDiscount * quantity);
    const lineSubtotal = Math.max(0, lineGross - lineDiscount);

    subtotal += lineGross;
    itemDiscounts += lineDiscount;
    totalItemCount += quantity;

    return {
      menuItem: entry._id || entry.menuItem || null,
      name: entry.name || 'Dish',
      price,
      quantity,
      discount: unitDiscount,
      gstPercentage: Math.max(0, Number(entry.gstPercentage) || 0),
      subtotal: lineSubtotal,
      notes: entry.notes || '',
    };
  });

  const extraDiscount = Math.max(0, Number(manualDiscount) || 0);
  const totalDiscount = Math.min(subtotal, itemDiscounts + extraDiscount);
  const subtotalAfterDiscount = Math.max(0, subtotal - totalDiscount);

  const safeServicePct = Math.max(0, Number(serviceChargePct) || 0);
  const safeTaxPct = Math.max(0, Number(taxPct) || 0);

  const serviceChargeAmount = Number(((subtotalAfterDiscount * safeServicePct) / 100).toFixed(2));
  const taxAmount = Number(((subtotalAfterDiscount * safeTaxPct) / 100).toFixed(2));
  const grandTotal = Math.round(subtotalAfterDiscount + serviceChargeAmount + taxAmount);

  return {
    items: computedItems,
    totalItemCount,
    subtotal,
    itemDiscounts,
    extraDiscount,
    totalDiscount,
    subtotalAfterDiscount,
    serviceChargeAmount,
    taxAmount,
    grandTotal,
  };
}
