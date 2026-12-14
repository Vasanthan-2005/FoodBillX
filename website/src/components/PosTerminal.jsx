import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  UserPlus,
  User,
  CreditCard,
  Smartphone,
  Banknote,
  Wallet,
  CheckCircle2,
  Clock,
  Tag,
  Utensils,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { calculateBillSummary } from '../utils/billingCalculations';
import { formatCurrency } from '../utils/formatters';

const PAYMENT_OPTIONS = [
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
];

export const PosTerminal = ({ settings, onOrderCreated }) => {
  const queryClient = useQueryClient();
  const searchInputRef = useRef(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [dietFilter, setDietFilter] = useState('ALL'); // 'ALL' | 'VEG' | 'NONVEG'
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [manualDiscount, setManualDiscount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [orderNotes, setOrderNotes] = useState('');

  // Customer linking state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [customerLookup, setCustomerLookup] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [newCustForm, setNewCustForm] = useState({ name: '', phone: '', address: '', loyaltyCardNumber: '' });
  const [actionError, setActionError] = useState('');

  const { data: menuData, isLoading: menuLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: reportsService.getMenu,
    staleTime: 15000,
  });

  const { data: customersData } = useQuery({
    queryKey: ['customers', 'pos-lookup'],
    queryFn: () => reportsService.getCustomers({ limit: 200 }),
    staleTime: 20000,
  });

  const categories = menuData?.categories || [];
  const menuItems = menuData?.items || [];
  const customers = customersData?.customers || [];

  const serviceChargePct = Number(settings?.serviceChargePercentage) || 0;
  const taxPct = Number(settings?.taxPercentage) || 0;
  const loyaltyTarget = Number(settings?.loyaltyTargetVisits) || 6;
  const loyaltyRewardType = settings?.loyaltyRewardType || 'Free Dish';

  const billSummary = useMemo(
    () =>
      calculateBillSummary(cart, {
        manualDiscount: Number(manualDiscount) || 0,
        serviceChargePct,
        taxPct,
      }),
    [cart, manualDiscount, serviceChargePct, taxPct]
  );

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategoryId !== 'ALL') {
        const catId = item.category?._id || item.category || '';
        if (catId.toString() !== selectedCategoryId) return false;
      }
      if (dietFilter === 'VEG' && !item.isVeg) return false;
      if (dietFilter === 'NONVEG' && item.isVeg) return false;
      if (q) {
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const catMatch = (item.categoryName || '').toLowerCase().includes(q);
        if (!nameMatch && !catMatch) return false;
      }
      return true;
    });
  }, [menuItems, selectedCategoryId, dietFilter, searchTerm]);

  const filteredCustomers = useMemo(() => {
    const q = customerLookup.trim().toLowerCase();
    if (!q) return customers.slice(0, 12);
    return customers
      .filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.loyaltyCardNumber || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [customers, customerLookup]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    cart.forEach((entry) => map.set(entry._id, entry.quantity));
    return map;
  }, [cart]);

  const addToCart = (item) => {
    if (item.isAvailable === false) return;
    setActionError('');
    setCart((prev) => {
      const existing = prev.find((c) => c._id === item._id);
      if (existing) {
        return prev.map((c) => (c._id === item._id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          _id: item._id,
          menuItem: item._id,
          name: item.name,
          price: Number(item.price) || 0,
          discount: Number(item.discount) || 0,
          gstPercentage: Number(item.gstPercentage) || 0,
          quantity: 1,
          isVeg: Boolean(item.isVeg),
          notes: '',
        },
      ];
    });
  };

  const updateCartQty = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c._id === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const updateCartItemNote = (itemId, notes) => {
    setCart((prev) => prev.map((c) => (c._id === itemId ? { ...c, notes } : c)));
  };

  const clearCart = () => {
    setCart([]);
    setManualDiscount('');
    setOrderNotes('');
    setSelectedCustomer(null);
    setGuestName('');
    setGuestPhone('');
    setActionError('');
  };

  const createCustomerMutation = useMutation({
    mutationFn: (payload) => reportsService.createCustomer(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      if (created) {
        setSelectedCustomer(created);
        setGuestName(created.name || '');
        setGuestPhone(created.phone || '');
      }
      setQuickAddOpen(false);
      setNewCustForm({ name: '', phone: '', address: '', loyaltyCardNumber: '' });
    },
    onError: (err) => {
      setActionError(err.message || 'Could not save customer');
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: (payload) => reportsService.createOrder(payload),
    onSuccess: (createdOrder) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
      clearCart();
      if (createdOrder && onOrderCreated) {
        onOrderCreated(createdOrder);
      }
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to create bill. Please check fields.');
    },
  });

  const handleCompleteOrder = () => {
    setActionError('');
    if (cart.length === 0) {
      setActionError('Add at least one dish to generate a bill.');
      return;
    }

    const payload = {
      items: billSummary.items,
      discountAmount: billSummary.extraDiscount,
      serviceChargePercentage: serviceChargePct,
      taxPercentage: taxPct,
      paymentMethod,
      paymentStatus,
      notes: orderNotes.trim(),
      customer: selectedCustomer?._id || undefined,
      customerName: selectedCustomer?.name || guestName.trim() || 'Walk-in Customer',
      customerPhone: selectedCustomer?.phone || guestPhone.trim() || '',
      loyaltyCardNumber: selectedCustomer?.loyaltyCardNumber || '',
    };

    createOrderMutation.mutate(payload);
  };

  const selectedCustomerNextVisit = selectedCustomer
    ? (selectedCustomer.totalVisits || 0) + 1
    : null;
  const isRewardUnlocked =
    selectedCustomerNextVisit &&
    loyaltyTarget > 0 &&
    selectedCustomerNextVisit % loyaltyTarget === 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT: Fast Menu Catalog (7 cols on XL) */}
      <div className="xl:col-span-7 space-y-4">
        {/* Search & Filter Toolbar */}
        <div className="hb-card p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search biryani, starters, drinks..."
                className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-sm text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#FAF3E0]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0A09] border border-stone-800 shrink-0">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'VEG', label: 'Veg' },
                { id: 'NONVEG', label: 'Non-Veg' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    dietFilter === opt.id
                      ? 'bg-[#EA580C] text-[#FAF3E0]'
                      : 'text-stone-400 hover:text-[#FAF3E0]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Food Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('ALL')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                selectedCategoryId === 'ALL'
                  ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                  : 'bg-[#0B0A09] border-stone-800 text-stone-400 hover:text-[#FAF3E0]'
              }`}
            >
              All Dishes ({menuItems.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategoryId(cat._id.toString())}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedCategoryId === cat._id.toString()
                    ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                    : 'bg-[#0B0A09] border-stone-800 text-stone-400 hover:text-[#FAF3E0]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Dish Grid */}
        {menuLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="hb-card h-36 animate-pulse bg-stone-900/50" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="hb-card p-10 text-center">
            <Utensils className="w-8 h-8 text-stone-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#FAF3E0]">No matching dishes found</p>
            <p className="text-xs text-stone-400 mt-1">
              Clear your search filter or add dishes from Menu & Categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredItems.map((item) => {
              const qty = cartQtyMap.get(item._id) || 0;
              const unavailable = item.isAvailable === false;
              const effectivePrice = Math.max(0, (Number(item.price) || 0) - (Number(item.discount) || 0));

              return (
                <motion.div
                  key={item._id}
                  whileTap={!unavailable ? { scale: 0.98 } : undefined}
                  className={`hb-card p-3 flex flex-col justify-between gap-2.5 transition-all ${
                    qty > 0
                      ? 'border-orange-500/55 bg-orange-950/15'
                      : unavailable
                        ? 'opacity-50 grayscale'
                        : 'hb-card-hover'
                  }`}
                >
                  <div>
                    {/* Optional Dish Visual + Diet Emblem */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-amber-500/20 shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                          <Utensils className="w-4 h-4 text-amber-400" />
                        </div>
                      )}

                      <span
                        className={`inline-flex items-center justify-center w-4 h-4 rounded border shrink-0 mt-0.5 ${
                          item.isVeg ? 'border-emerald-500' : 'border-rose-500'
                        }`}
                        title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.isVeg ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-[#FAF3E0] line-clamp-2 leading-snug">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-stone-400 mt-0.5 truncate">
                      {item.categoryName || 'Main Course'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-800/80">
                    <div>
                      <p className="font-display text-sm font-bold text-amber-300 tabular-nums">
                        {formatCurrency(effectivePrice)}
                      </p>
                      {Number(item.discount) > 0 && (
                        <p className="text-[10px] text-stone-500 line-through tabular-nums">
                          {formatCurrency(item.price)}
                        </p>
                      )}
                    </div>

                    {unavailable ? (
                      <span className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300">
                        Sold Out
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-[#FAF3E0] text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 bg-[#0B0A09] border border-orange-500/40 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item._id, -1)}
                          className="p-1 rounded text-stone-300 hover:text-white hover:bg-stone-800"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-1.5 text-xs font-bold text-amber-300 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item._id, 1)}
                          className="p-1 rounded text-stone-300 hover:text-white hover:bg-stone-800"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT: High-Speed Order Bill Panel (5 cols on XL) */}
      <div className="xl:col-span-5 xl:sticky xl:top-4 space-y-4">
        <div className="hb-card p-5 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-amber-500/12">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#F97316]" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#FAF3E0]">
                  Current Bill ({billSummary.totalItemCount} items)
                </h2>
                <p className="text-[11px] text-stone-400">Instant counter checkout</p>
              </div>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {/* Customer Selector */}
          <div className="space-y-2 relative">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Customer & Loyalty
              </label>
              <button
                type="button"
                onClick={() => setQuickAddOpen((v) => !v)}
                className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Quick Add Guest
              </button>
            </div>

            {selectedCustomer ? (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#FAF3E0] truncate">
                    {selectedCustomer.name} • {selectedCustomer.phone}
                  </p>
                  <p className="text-[11px] text-amber-300 truncate">
                    {isRewardUnlocked
                      ? `Reward Eligible (${loyaltyRewardType}) on this visit!`
                      : `Visit #${selectedCustomerNextVisit} (${loyaltyTarget - (selectedCustomerNextVisit % loyaltyTarget)} left for ${loyaltyRewardType})`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setGuestName('');
                    setGuestPhone('');
                  }}
                  className="p-1 text-stone-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customerLookup || guestName}
                      onFocus={() => setCustomerDropdownOpen(true)}
                      onChange={(e) => {
                        setCustomerLookup(e.target.value);
                        setGuestName(e.target.value);
                        setCustomerDropdownOpen(true);
                      }}
                      placeholder="Walk-in / Search guest"
                      className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
                  />
                </div>

                {customerDropdownOpen && filteredCustomers.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 max-h-44 overflow-y-auto rounded-xl bg-[#191512] border border-amber-500/25 shadow-2xl z-30 divide-y divide-stone-800/70">
                    {filteredCustomers.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => {
                          setSelectedCustomer(c);
                          setCustomerLookup('');
                          setCustomerDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-orange-500/15 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-[#FAF3E0] truncate">{c.name}</span>
                        <span className="text-stone-400 text-[11px] tabular-nums shrink-0 ml-2">
                          {c.phone} • {c.totalVisits || 0}v
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCustomerDropdownOpen(false)}
                      className="w-full px-3 py-1.5 text-center text-[11px] text-stone-400 hover:text-white bg-black/30"
                    >
                      Close Suggestions
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Quick Add Customer Form */}
            {quickAddOpen && (
              <div className="p-3 rounded-xl bg-[#0B0A09] border border-amber-500/25 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                  <span>Register New Customer</span>
                  <button type="button" onClick={() => setQuickAddOpen(false)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Full name *"
                    value={newCustForm.name}
                    onChange={(e) => setNewCustForm((p) => ({ ...p, name: e.target.value }))}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-[#FAF3E0]"
                  />
                  <input
                    type="tel"
                    placeholder="Phone *"
                    value={newCustForm.phone}
                    onChange={(e) => setNewCustForm((p) => ({ ...p, phone: e.target.value }))}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-xs text-[#FAF3E0]"
                  />
                </div>
                <button
                  type="button"
                  disabled={createCustomerMutation.isPending || !newCustForm.name.trim() || !newCustForm.phone.trim()}
                  onClick={() => createCustomerMutation.mutate(newCustForm)}
                  className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {createCustomerMutation.isPending ? 'Saving...' : 'Save & Link Customer'}
                </button>
              </div>
            )}
          </div>

          {/* Cart Items List */}
          <div className="max-h-64 overflow-y-auto pr-1 space-y-2">
            <AnimatePresence initial={false}>
              {cart.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-stone-800 rounded-xl text-xs text-stone-500">
                  Tap dishes on the left to add them to this bill.
                </div>
              ) : (
                cart.map((entry, idx) => {
                  const computed = billSummary.items[idx];
                  return (
                    <motion.div
                      key={entry._id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="p-2.5 rounded-xl bg-[#0B0A09] border border-stone-800/90 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#FAF3E0] truncate">
                            {entry.name}
                          </p>
                          <p className="text-[11px] text-stone-400 tabular-nums">
                            {formatCurrency(entry.price)} × {entry.quantity}
                            {entry.discount > 0 ? ` (-${formatCurrency(entry.discount)}/ea)` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry._id, -1)}
                            className="w-6 h-6 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center text-stone-300 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-[#FAF3E0] tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry._id, 1)}
                            className="w-6 h-6 rounded-lg bg-stone-900 border border-stone-700 flex items-center justify-center text-stone-300 hover:text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="w-16 text-right text-xs font-bold text-amber-300 tabular-nums">
                            {formatCurrency(computed?.subtotal ?? 0)}
                          </span>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={entry.notes || ''}
                        onChange={(e) => updateCartItemNote(entry._id, e.target.value)}
                        placeholder="Kitchen note (e.g., extra masala, less spicy)"
                        className="w-full px-2 py-1 rounded bg-stone-900/70 border border-stone-800 text-[11px] text-stone-300 placeholder:text-stone-600 focus:outline-none focus:border-stone-700"
                      />
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>

          {/* Discount & Notes */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-stone-400 mb-1 flex items-center gap-1">
                <Tag className="w-3 h-3 text-amber-400" />
                Extra Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={manualDiscount}
                onChange={(e) => setManualDiscount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] tabular-nums focus:outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-400 mb-1">Bill Note / Table #</label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Table 4 / Parcel"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Totals Breakdown */}
          <div className="p-3.5 rounded-xl bg-[#0B0A09] border border-amber-500/15 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-stone-400">
              <span>Items Subtotal</span>
              <span>{formatCurrency(billSummary.subtotal)}</span>
            </div>
            {billSummary.totalDiscount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Total Discount</span>
                <span>-{formatCurrency(billSummary.totalDiscount)}</span>
              </div>
            )}
            {serviceChargePct > 0 && (
              <div className="flex justify-between text-stone-400">
                <span>Service Charge ({serviceChargePct}%)</span>
                <span>{formatCurrency(billSummary.serviceChargeAmount)}</span>
              </div>
            )}
            {taxPct > 0 && (
              <div className="flex justify-between text-stone-400">
                <span>GST / Tax ({taxPct}%)</span>
                <span>{formatCurrency(billSummary.taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-2 border-t border-stone-800">
              <span className="font-display font-bold text-sm text-[#FAF3E0]">Grand Total</span>
              <span className="font-display font-bold text-xl text-amber-300">
                {formatCurrency(billSummary.grandTotal)}
              </span>
            </div>
          </div>

          {/* Payment Method & Settlement Status */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1 transition-all ${
                      active
                        ? 'bg-orange-500/20 border-orange-500 text-amber-200'
                        : 'bg-[#0B0A09] border-stone-800 text-stone-400 hover:text-[#FAF3E0]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentStatus('paid')}
                className={`py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  paymentStatus === 'paid'
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                    : 'bg-[#0B0A09] border-stone-800 text-stone-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Paid Now
              </button>
              <button
                type="button"
                onClick={() => setPaymentStatus('pending')}
                className={`py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  paymentStatus === 'pending'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-[#0B0A09] border-stone-800 text-stone-400'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Mark Pending Bill
              </button>
            </div>
          </div>

          {actionError && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCompleteOrder}
            disabled={cart.length === 0 || createOrderMutation.isPending}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#F97316] via-[#EA580C] to-[#D97706] hover:brightness-110 disabled:opacity-45 text-[#FAF3E0] font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-950/60 transition-all"
          >
            {createOrderMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {createOrderMutation.isPending
              ? 'Generating Bill...'
              : `Generate Bill (${formatCurrency(billSummary.grandTotal)})`}
          </button>
        </div>
      </div>
    </div>
  );
};
