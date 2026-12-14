import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Wallet,
  Plus,
  Search,
  Trash2,
  Edit3,
  Tag,
  X,
  Loader2,
  Target,
  AlertCircle,
} from 'lucide-react';
import { reportsService } from '../services/reportsService';
import { formatCurrency, formatDateOnly, formatNumber } from '../utils/formatters';

export const ExpensesPage = ({ filterParams = {}, analytics = {}, settings = {} }) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Kitchen Supplies',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', filterParams, searchTerm, selectedCategory, currentPage],
    queryFn: () =>
      reportsService.getExpenses({
        ...filterParams,
        search: searchTerm,
        category: selectedCategory,
        page: currentPage,
        limit: 20,
      }),
    staleTime: 5000,
  });

  const expenses = data?.expenses || [];
  const totalAmount = data?.totalAmount ?? analytics?.kpis?.expensesTotal ?? 0;
  const totalCount = data?.total ?? expenses.length;
  const totalPages = data?.totalPages || 1;
  const categories = data?.categories || [];
  const monthlyBudget = analytics?.kpis?.monthlyBudget ?? settings?.monthlyExpenseBudget ?? 0;

  const invalidateExpenses = () => {
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    queryClient.invalidateQueries({ queryKey: ['syncStatus'] });
  };

  const saveExpenseMutation = useMutation({
    mutationFn: (payload) =>
      editingExpense
        ? reportsService.updateExpense(editingExpense._id, payload)
        : reportsService.createExpense(payload),
    onSuccess: () => {
      invalidateExpenses();
      setExpenseModalOpen(false);
      setEditingExpense(null);
    },
    onError: (err) => setFormError(err.message || 'Could not save expense'),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id) => reportsService.deleteExpense(id),
    onSuccess: invalidateExpenses,
  });

  const addCategoryMutation = useMutation({
    mutationFn: (name) => reportsService.createExpenseCategory({ name }),
    onSuccess: () => {
      invalidateExpenses();
      setNewCatName('');
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id) => reportsService.deleteExpenseCategory(id),
    onSuccess: invalidateExpenses,
  });

  const saveBudgetMutation = useMutation({
    mutationFn: (budgetAmount) =>
      reportsService.upsertBudget({
        month: new Date().toISOString().slice(0, 7),
        budgetAmount: Number(budgetAmount) || 0,
      }),
    onSuccess: () => {
      invalidateExpenses();
      setBudgetModalOpen(false);
    },
  });

  const openNewExpense = () => {
    setFormError('');
    setEditingExpense(null);
    setExpForm({
      title: '',
      category: categories[0]?.name || 'Kitchen Supplies',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setExpenseModalOpen(true);
  };

  const openEditExpense = (row) => {
    setFormError('');
    setEditingExpense(row);
    setExpForm({
      title: row.title || '',
      category: row.category || 'Miscellaneous',
      amount: String(row.amount ?? ''),
      date: row.date ? new Date(row.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      notes: row.notes || '',
    });
    setExpenseModalOpen(true);
  };

  return (
    <div className="space-y-5 mb-10">
      {/* Header Summary Bar */}
      <div className="hb-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#FAF3E0] flex items-center gap-2">
            <Wallet className="w-5 h-5 text-rose-400" />
            Expense Ledger & Budgets ({formatNumber(totalCount)} entries)
          </h2>
          <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
            Period Total: <span className="text-rose-300 font-bold">{formatCurrency(totalAmount)}</span>
            {' · '}
            Monthly Budget: <span className="text-amber-300 font-bold">{formatCurrency(monthlyBudget)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBudgetInput(String(monthlyBudget || ''));
              setBudgetModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-[#0B0A09] hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <Target className="w-3.5 h-3.5 text-amber-400" />
            Set Budget
          </button>

          <button
            type="button"
            onClick={() => setCatManagerOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#0B0A09] hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <Tag className="w-3.5 h-3.5 text-[#F97316]" />
            Categories ({categories.length})
          </button>

          <button
            type="button"
            onClick={openNewExpense}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" />
            Log Expense
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="hb-card p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search expense title or notes..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0] placeholder:text-stone-500 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setCurrentPage(1);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              selectedCategory === 'ALL'
                ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                : 'bg-[#0B0A09] border-stone-800 text-stone-400'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id || cat.name}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.name);
                setCurrentPage(1);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                selectedCategory === cat.name
                  ? 'bg-orange-500/20 border-orange-500/50 text-amber-200'
                  : 'bg-[#0B0A09] border-stone-800 text-stone-400'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Expenses Table */}
      <div className="hb-card p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-800 text-[11px] uppercase tracking-wider text-stone-400">
              <th className="py-3 pr-3">Date</th>
              <th className="py-3 px-3">Title & Notes</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3 text-right">Amount</th>
              <th className="py-3 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/70 text-xs">
            {isLoading && expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-stone-500">Loading expenses...</td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-stone-500">
                  No expenses logged for this filter.
                </td>
              </tr>
            ) : (
              expenses.map((exp) => (
                <tr key={exp._id} className="hover:bg-stone-900/50">
                  <td className="py-3 pr-3 text-stone-300 tabular-nums whitespace-nowrap">
                    {formatDateOnly(exp.date || exp.createdAt)}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-[#FAF3E0]">{exp.title || exp.category}</p>
                    {exp.notes && <p className="text-[11px] text-stone-500 mt-0.5">{exp.notes}</p>}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-900 border border-stone-700 text-[11px] text-amber-300">
                      {exp.category || 'Miscellaneous'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-rose-300 tabular-nums whitespace-nowrap">
                    {formatCurrency(exp.amount)}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditExpense(exp)}
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-stone-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          window.confirm(`Delete expense "${exp.title || exp.category}"?`) &&
                          deleteExpenseMutation.mutate(exp._id)
                        }
                        className="p-1.5 rounded-lg bg-[#0B0A09] hover:bg-rose-950/60 border border-stone-800 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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

      {/* Add / Edit Expense Modal */}
      {expenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                {editingExpense ? 'Edit Expense' : 'Record New Expense'}
              </h3>
              <button type="button" onClick={() => setExpenseModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFormError('');
                saveExpenseMutation.mutate({
                  ...expForm,
                  amount: Number(expForm.amount) || 0,
                });
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block text-stone-300 font-medium mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={expForm.title}
                  onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Basmati Rice sacks / Mutton purchase / Gas refill"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Category</label>
                  <select
                    value={expForm.category}
                    onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                  >
                    <option value="Miscellaneous">Miscellaneous</option>
                    <option value="Kitchen Supplies">Kitchen Supplies</option>
                    <option value="Meat & Poultry">Meat & Poultry</option>
                    <option value="Utilities & Gas">Utilities & Gas</option>
                    <option value="Staff & Wages">Staff & Wages</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={expForm.amount}
                    onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={expForm.date}
                  onChange={(e) => setExpForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={expForm.notes}
                  onChange={(e) => setExpForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Vendor or bill reference"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-[#FAF3E0]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveExpenseMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] font-semibold flex items-center gap-1.5"
                >
                  {saveExpenseMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expense Categories Manager Modal */}
      {catManagerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                Expense Categories
              </h3>
              <button type="button" onClick={() => setCatManagerOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newCatName.trim()) addCategoryMutation.mutate(newCatName.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New expense category..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-xs text-[#FAF3E0]"
              />
              <button
                type="submit"
                disabled={addCategoryMutation.isPending || !newCatName.trim()}
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold disabled:opacity-50"
              >
                Add
              </button>
            </form>

            <div className="max-h-56 overflow-y-auto divide-y divide-stone-800/80">
              {categories.length === 0 ? (
                <p className="py-6 text-center text-xs text-stone-500">No custom expense categories yet.</p>
              ) : (
                categories.map((c) => (
                  <div key={c._id} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-[#FAF3E0] font-medium">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => deleteCategoryMutation.mutate(c._id)}
                      className="p-1.5 rounded text-rose-400 hover:bg-rose-950/60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Monthly Budget Modal */}
      {budgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#FAF3E0]">
                Monthly Expense Budget
              </h3>
              <button type="button" onClick={() => setBudgetModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveBudgetMutation.mutate(budgetInput);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block text-stone-300 font-medium mb-1">
                  Target Monthly Spend Cap (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0A09] border border-stone-800 text-sm text-[#FAF3E0] tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveBudgetMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] font-semibold"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
