import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, UserCheck, KeyRound, Phone, X, AlertCircle, Loader2 } from 'lucide-react';
import { reportsService } from '../services/reportsService';

export const RoleAuthModal = ({
  isOpen,
  onClose,
  currentRole,
  pendingTargetLabel,
  onRoleChange,
}) => {
  const [authMethod, setAuthMethod] = useState('master'); // 'master' | 'phone'
  const [masterId, setMasterId] = useState('');
  const [masterPassword, setMasterPassword] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleMasterUnlock = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await reportsService.masterLogin({
        masterId: masterId.trim(),
        masterPassword,
      });
      if (res?.verified || res?.data?.verified) {
        onRoleChange('admin', `Master (${masterId.trim()})`);
        onClose();
      } else {
        setError(res?.message || 'Verification failed.');
      }
    } catch (err) {
      setError(err.message || 'Invalid master credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneUnlock = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await reportsService.verifyOwner(ownerPhone.trim());
      if (res?.verified || res?.data?.verified) {
        onRoleChange('admin', `Owner (${ownerPhone.trim()})`);
        onClose();
      } else {
        setError('Phone number did not match registered business owner.');
      }
    } catch (err) {
      setError(err.message || 'Owner verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchCashier = () => {
    onRoleChange('cashier', 'Front Desk Terminal');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          className="w-full max-w-md hb-card p-6 relative"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#F97316]" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[#FAF3E0]">
                Terminal Role & Access Control
              </h3>
              <p className="text-xs text-stone-400">
                Current Mode: <span className="text-amber-300 font-semibold uppercase">{currentRole}</span>
              </p>
            </div>
          </div>

          {pendingTargetLabel && (
            <div className="mb-4 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
              Admin/Owner verification is required to open <span className="font-semibold">{pendingTargetLabel}</span>.
            </div>
          )}

          {/* Switch to Cashier Mode */}
          {currentRole === 'admin' && (
            <div className="mb-5 p-3.5 rounded-xl bg-stone-900/70 border border-stone-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#FAF3E0] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                  Lock into Cashier Mode
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Allows POS billing, viewing orders & customers while locking reports, expenses & settings.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSwitchCashier}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold transition-colors"
              >
                Enable Lock
              </button>
            </div>
          )}

          {/* Unlock Admin Form */}
          <div className="space-y-4">
            <div className="flex p-1 rounded-xl bg-stone-900/80 border border-stone-800">
              <button
                type="button"
                onClick={() => { setAuthMethod('master'); setError(''); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  authMethod === 'master'
                    ? 'bg-[#EA580C] text-[#FAF3E0] shadow'
                    : 'text-stone-400 hover:text-[#FAF3E0]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Master Login
              </button>
              <button
                type="button"
                onClick={() => { setAuthMethod('phone'); setError(''); }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  authMethod === 'phone'
                    ? 'bg-[#EA580C] text-[#FAF3E0] shadow'
                    : 'text-stone-400 hover:text-[#FAF3E0]'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                Owner Phone
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {authMethod === 'master' ? (
              <form onSubmit={handleMasterUnlock} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Master ID
                  </label>
                  <input
                    type="text"
                    required
                    value={masterId}
                    onChange={(e) => setMasterId(e.target.value)}
                    placeholder="Enter master ID"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900/90 border border-stone-700/80 text-sm text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Master Password
                  </label>
                  <input
                    type="password"
                    required
                    value={masterPassword}
                    onChange={(e) => setMasterPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900/90 border border-stone-700/80 text-sm text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-all"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {currentRole === 'admin' ? 'Re-Verify Admin Access' : 'Unlock Admin / Owner Mode'}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePhoneUnlock} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Registered Business Owner Phone
                  </label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="Enter 10-digit registered number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900/90 border border-stone-700/80 text-sm text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-all"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Verify Owner Phone
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
