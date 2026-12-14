import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Settings,
  Save,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Store,
  Lock,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';

export const SettingsManagement = ({
  settings = {},
  role,
  operatorName,
  onOpenRoleModal,
}) => {
  const queryClient = useQueryClient();
  const isAdmin = role === 'admin';

  const [formState, setFormState] = useState({
    businessName: 'Honeymoon Briyani',
    phone: '',
    address: '',
    invoicePrefix: 'B',
    serviceChargePercentage: '0',
    taxPercentage: '0',
    loyaltyTargetVisits: '6',
    loyaltyRewardType: 'Free Drink',
    monthlyExpenseBudget: '0',
    invoiceFooter: 'Thank you for dining with us!',
  });

  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      setFormState({
        businessName: settings.businessName || 'Honeymoon Briyani',
        phone: settings.phone || '',
        address: settings.address || '',
        invoicePrefix: settings.invoicePrefix || 'B',
        serviceChargePercentage: String(settings.serviceChargePercentage ?? 0),
        taxPercentage: String(settings.taxPercentage ?? 0),
        loyaltyTargetVisits: String(settings.loyaltyTargetVisits ?? 6),
        loyaltyRewardType: settings.loyaltyRewardType || 'Free Drink',
        monthlyExpenseBudget: String(settings.monthlyExpenseBudget ?? 0),
        invoiceFooter: settings.invoiceFooter || 'Thank you for dining with us!',
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (payload) => reportsService.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setSaveError('');
      setSaveMessage('Business settings updated & synced to counter terminals.');
      setTimeout(() => setSaveMessage(''), 4000);
    },
    onError: (err) => {
      setSaveMessage('');
      setSaveError(err.message || 'Failed to update business settings.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenRoleModal?.('Business Settings');
      return;
    }
    setSaveError('');
    saveMutation.mutate({
      businessName: formState.businessName.trim(),
      phone: formState.phone.trim(),
      address: formState.address.trim(),
      invoicePrefix: formState.invoicePrefix.trim() || 'B',
      serviceChargePercentage: Math.max(0, Number(formState.serviceChargePercentage) || 0),
      taxPercentage: Math.max(0, Number(formState.taxPercentage) || 0),
      loyaltyTargetVisits: Math.max(1, Number(formState.loyaltyTargetVisits) || 6),
      loyaltyRewardType: formState.loyaltyRewardType.trim() || 'Free Drink',
      loyaltyRewardDescription: formState.loyaltyRewardType.trim() || 'Free Drink',
      monthlyExpenseBudget: Math.max(0, Number(formState.monthlyExpenseBudget) || 0),
      invoiceFooter: formState.invoiceFooter.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
      {/* Left: Role & Security Access Panel */}
      <div className="lg:col-span-4 space-y-4">
        <div className="hb-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isAdmin
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                {isAdmin ? 'Admin / Owner Session' : 'Cashier Terminal Lock'}
              </h3>
              <p className="text-xs text-stone-400">{operatorName || 'Authenticated session'}</p>
            </div>
          </div>

          <p className="text-xs text-stone-400 leading-relaxed">
            {isAdmin
              ? 'Full access enabled for menu pricing, financial reports, invoice deletions, expenses, and outlet configuration.'
              : 'Restricted mode active for fast POS billing. Sensitive edits, financial exports, and settings require owner verification.'}
          </p>

          <button
            type="button"
            onClick={() => onOpenRoleModal?.()}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center justify-center gap-2 shadow"
          >
            {isAdmin ? <UserCheck className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {isAdmin ? 'Switch Role / Lock Terminal' : 'Unlock Admin / Owner Access'}
          </button>
        </div>

        <div className="hb-card p-5 space-y-2 text-xs text-stone-400">
          <p className="font-semibold text-[#FAF3E0] flex items-center gap-1.5">
            <Settings className="w-4 h-4 text-amber-400" />
            Sync & Tax Behavior
          </p>
          <p>
            Keep Tax % at <span className="text-amber-300 font-semibold">0%</span> when operating without GST invoices. Service charge % and Loyalty rules immediately apply on both POS counters.
          </p>
        </div>
      </div>

      {/* Right: Business Profile & Billing Rules Form */}
      <div className="lg:col-span-8">
        <div className="hb-card p-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-stone-800">
            <div className="flex items-center gap-2.5">
              <Store className="w-5 h-5 text-[#F97316]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#FAF3E0]">
                  Restaurant Profile, Billing & Loyalty Settings
                </h2>
                <p className="text-xs text-stone-400">
                  Synchronized across cloud backend and printed thermal receipts
                </p>
              </div>
            </div>
            {!isAdmin && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            )}
          </div>

          {saveMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {saveMessage}
            </div>
          )}

          {saveError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {saveError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Business Name *</label>
                <input
                  type="text"
                  required
                  disabled={!isAdmin}
                  value={formState.businessName}
                  onChange={(e) => setFormState((p) => ({ ...p, businessName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">
                  Owner / Outlet Phone (used for phone verification)
                </label>
                <input
                  type="tel"
                  disabled={!isAdmin}
                  value={formState.phone}
                  onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-stone-300 font-medium mb-1">Outlet Address</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={formState.address}
                onChange={(e) => setFormState((p) => ({ ...p, address: e.target.value }))}
                placeholder="Receipt header address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Bill Prefix</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={formState.invoicePrefix}
                  onChange={(e) => setFormState((p) => ({ ...p, invoicePrefix: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">Service Charge %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  disabled={!isAdmin}
                  value={formState.serviceChargePercentage}
                  onChange={(e) => setFormState((p) => ({ ...p, serviceChargePercentage: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">Tax %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  disabled={!isAdmin}
                  value={formState.taxPercentage}
                  onChange={(e) => setFormState((p) => ({ ...p, taxPercentage: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">Monthly Budget (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  disabled={!isAdmin}
                  value={formState.monthlyExpenseBudget}
                  onChange={(e) => setFormState((p) => ({ ...p, monthlyExpenseBudget: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Loyalty Target Visits</label>
                <input
                  type="number"
                  min="1"
                  disabled={!isAdmin}
                  value={formState.loyaltyTargetVisits}
                  onChange={(e) => setFormState((p) => ({ ...p, loyaltyTargetVisits: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-stone-300 font-medium mb-1">Loyalty Reward</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={formState.loyaltyRewardType}
                  onChange={(e) => setFormState((p) => ({ ...p, loyaltyRewardType: e.target.value }))}
                  placeholder="Free Drink / Free Dessert"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-stone-300 font-medium mb-1">Thermal Receipt Footer</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={formState.invoiceFooter}
                onChange={(e) => setFormState((p) => ({ ...p, invoiceFooter: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] disabled:opacity-60"
              />
            </div>

            <div className="flex justify-end pt-3 border-t border-stone-800">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] font-semibold flex items-center gap-2 shadow disabled:opacity-50"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isAdmin ? 'Save & Sync Settings' : 'Unlock Admin to Edit'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
