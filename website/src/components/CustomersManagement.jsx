import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Search,
  Plus,
  Edit3,
  Trash2,
  CreditCard,
  Phone,
  MapPin,
  X,
  Loader2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const CustomersManagement = ({ isAdmin = true, onRequireAdmin }) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    address: '',
    loyaltyCardNumber: '',
    notes: '',
  });
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['customers', searchTerm, currentPage],
    queryFn: () =>
      reportsService.getCustomers({
        search: searchTerm,
        page: currentPage,
        limit: 20,
      }),
    staleTime: 10000,
  });

  const customers = data?.customers || [];
  const totalCount = data?.total ?? customers.length;
  const totalPages = data?.totalPages || 1;

  const invalidateCustomers = () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingCustomer
        ? reportsService.updateCustomer(editingCustomer._id, payload)
        : reportsService.createCustomer(payload),
    onSuccess: () => {
      invalidateCustomers();
      setModalOpen(false);
      setEditingCustomer(null);
    },
    onError: (err) => setFormError(err.message || 'Could not save customer'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => reportsService.deleteCustomer(id),
    onSuccess: invalidateCustomers,
  });

  const openAdd = () => {
    setFormError('');
    setEditingCustomer(null);
    setFormState({
      name: '',
      phone: '',
      address: '',
      loyaltyCardNumber: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (cust) => {
    setFormError('');
    setEditingCustomer(cust);
    setFormState({
      name: cust.name || '',
      phone: cust.phone || '',
      address: cust.address || '',
      loyaltyCardNumber: cust.loyaltyCardNumber || '',
      notes: cust.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    saveMutation.mutate(formState);
  };

  return (
    <div className="space-y-5 mb-10">
      {/* Header Bar */}
      <div className="hb-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#FAF3E0] flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-300" />
            Customer Directory & Loyalty ({formatNumber(totalCount)})
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Track guest phone numbers, visit frequency, total spend & loyalty cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, phone or card #..."
              className="w-60 pl-9 pr-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Customer Cards / Table */}
      <div className="hb-card p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-800 text-[11px] uppercase tracking-wider text-stone-400">
              <th className="py-3 pr-3">Guest Name</th>
              <th className="py-3 px-3">Phone</th>
              <th className="py-3 px-3">Loyalty Card</th>
              <th className="py-3 px-3 text-center">Visits</th>
              <th className="py-3 px-3 text-right">Total Spent</th>
              <th className="py-3 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/70 text-xs">
            {isLoading && customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-stone-500">
                  Loading customer directory...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-stone-500">
                  No matching customers found.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c._id} className="hover:bg-stone-900/50">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#FAF3E0]">{c.name}</p>
                    {c.address && (
                      <p className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5 truncate max-w-[220px]">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {c.address}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3 text-stone-200 tabular-nums whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-amber-400" />
                      {c.phone}
                    </span>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {c.loyaltyCardNumber ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold text-[11px] tabular-nums">
                        <CreditCard className="w-3 h-3" />
                        {c.loyaltyCardNumber}
                      </span>
                    ) : (
                      <span className="text-stone-600">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-stone-200 tabular-nums">
                    {formatNumber(c.totalVisits || 0)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-amber-300 tabular-nums whitespace-nowrap">
                    {formatCurrency(c.totalSpent || 0)}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-stone-300"
                        title="Edit customer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isAdmin
                            ? window.confirm(`Delete customer "${c.name}"?`) && deleteMutation.mutate(c._id)
                            : onRequireAdmin?.('Deleting Customer Records')
                        }
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-rose-950/60 border border-stone-800 text-rose-400"
                        title={isAdmin ? 'Delete customer' : 'Admin unlock required'}
                      >
                        {isAdmin ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-stone-800 text-xs text-stone-400">
            <span>Page {currentPage} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-[#0B0A09] border border-stone-800 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#0B0A09] border border-stone-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                {editingCustomer ? 'Edit Guest Profile' : 'Register New Guest'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Guest Name"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                  />
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Loyalty Card #</label>
                  <input
                    type="text"
                    value={formState.loyaltyCardNumber}
                    onChange={(e) => setFormState((p) => ({ ...p, loyaltyCardNumber: e.target.value }))}
                    placeholder="HMB-101"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Address (optional)</label>
                <input
                  type="text"
                  value={formState.address}
                  onChange={(e) => setFormState((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Street, Area"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={formState.notes}
                  onChange={(e) => setFormState((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Preferences or VIP note"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] font-semibold flex items-center gap-1.5"
                >
                  {saveMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
