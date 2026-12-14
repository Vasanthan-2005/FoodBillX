import React, { useState } from 'react';
import {
  Download,
  Printer,
  FileText,
  FileSpreadsheet,
  Database,
  CheckCircle2,
  Users,
  Wallet,
  Cloud,
} from 'lucide-react';
import {
  exportBusinessReportPDF,
  exportCustomersToExcel,
  exportExpensesToExcel,
  exportFullBackupExcel,
  exportOrdersToCSV,
  exportOrdersToExcel,
  exportTopItemsToCSV,
  printReportPage,
} from '../utils/exportHelpers';
import { reportsService } from '../services/reportsService';
import { formatNumber } from '../utils/formatters';

export const ExportActions = ({
  analytics = {},
  settings = {},
  syncStatus = {},
  periodLabel = 'Selected Period',
}) => {
  const { recentOrders = [], topSellingItems = [] } = analytics;
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const counts = syncStatus?.counts || {};

  const showToast = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleFullCloudExcelBackup = async () => {
    try {
      setIsExporting(true);
      const exportPayload = await reportsService.fetchCloudExport();
      const cloudData = exportPayload?.data || exportPayload;
      exportFullBackupExcel({
        customers: cloudData.customers || [],
        orders: cloudData.orders || [],
        expenses: cloudData.expenses || [],
        expenseCategories: cloudData.expenseCategories || [],
        categories: cloudData.categories || [],
        menuItems: cloudData.menuItems || [],
        monthlyBudgets: cloudData.monthlyBudgets || [],
        settings: cloudData.businessSettings || settings,
      });
      showToast(
        `Complete Excel backup downloaded (${formatNumber(
          exportPayload?.summary?.totalRecords || 0
        )} cloud records across all 8 sheets).`
      );
    } catch (err) {
      showToast(`Backup export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCustomersExcel = async () => {
    try {
      setIsExporting(true);
      const res = await reportsService.getCustomers({ page: 1, limit: 200 });
      exportCustomersToExcel(res.customers || []);
      showToast(`Exported ${formatNumber(res.customers?.length || 0)} customer records.`);
    } catch (err) {
      showToast(`Customer export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleOrdersExcel = async () => {
    try {
      setIsExporting(true);
      const res = await reportsService.getOrders({ period: 'allTime', page: 1, limit: 200 });
      exportOrdersToExcel(res.orders || recentOrders);
      showToast('Orders spreadsheet downloaded (.xlsx).');
    } catch {
      exportOrdersToExcel(recentOrders);
      showToast('Orders spreadsheet downloaded from current period.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExpensesExcel = async () => {
    try {
      setIsExporting(true);
      const res = await reportsService.getExpenses({ period: 'allTime', page: 1, limit: 200 });
      exportExpensesToExcel(res.expenses || []);
      showToast(`Exported ${formatNumber(res.expenses?.length || 0)} expense records (.xlsx).`);
    } catch (err) {
      showToast(`Expenses export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCloudJson = async () => {
    try {
      setIsExporting(true);
      const data = await reportsService.exportMongoDBBackup();
      const total = data?.summary?.totalRecords ?? 'all';
      showToast(`Exported ${formatNumber(total)} cloud documents as JSON.`);
    } catch (err) {
      showToast(`JSON export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const summaryItems = [
    { label: 'Orders', value: counts.orders ?? 0 },
    { label: 'Expenses', value: counts.expenses ?? 0 },
    { label: 'Customers', value: counts.customers ?? 0 },
    { label: 'Menu Items', value: counts.menuItems ?? 0 },
    { label: 'Food Categories', value: counts.categories ?? 0 },
    { label: 'Expense Cats', value: counts.expenseCategories ?? 0 },
  ];

  return (
    <section className="space-y-6 mb-12 no-print">
      {/* Live Cloud Inventory */}
      <div className="hb-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Cloud className="w-5 h-5 text-[#F97316]" />
          <h3 className="font-display text-base font-bold text-[#FAF3E0]">
            Cloud Synchronized Vault Inventory
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="p-3.5 rounded-xl bg-[#0B0A09] border border-amber-500/15 text-center"
            >
              <span className="text-[11px] font-medium text-stone-400 block">
                {item.label}
              </span>
              <span className="font-display text-xl font-bold text-[#FAF3E0] tabular-nums mt-0.5 block">
                {formatNumber(item.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Export Suite */}
      <div className="hb-card p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#FAF3E0] flex items-center gap-2">
            <Download className="w-5 h-5 text-[#F97316]" />
            <span>Financial Reports & Full Cloud Backups</span>
          </h3>
          <p className="text-xs text-stone-400 mt-0.5">
            Download PDF business summaries, multi-sheet Excel store backups, or structured JSON snapshots.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => exportBusinessReportPDF({ analytics, settings, periodLabel })}
            className="p-4 rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] shadow-lg shadow-orange-950/50 text-left flex items-start gap-3 transition-all"
          >
            <div className="w-9 h-9 rounded-lg bg-black/20 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Business Report (PDF)</span>
              <span className="text-xs text-orange-100 block mt-0.5">
                Revenue, expenses, net profit & top dishes for {periodLabel}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleFullCloudExcelBackup}
            disabled={isExporting}
            className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 hover:border-amber-400/50 border border-amber-500/35 text-[#FAF3E0] text-left flex items-start gap-3 transition-all disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Full Store Backup (8-Sheet Excel)</span>
              <span className="text-xs text-stone-300 block mt-0.5">
                Orders, Expenses, Customers, Menu, Budgets & Settings
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleOrdersExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-[#0B0A09] hover:border-orange-500/40 border border-stone-800 text-[#FAF3E0] text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Order History (Excel)</span>
              <span className="text-xs text-stone-400 block mt-0.5">
                Bills with exact IST timestamps, items & totals (.xlsx)
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleExpensesExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-[#0B0A09] hover:border-orange-500/40 border border-stone-800 text-[#FAF3E0] text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-300 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Expenses Ledger (Excel)</span>
              <span className="text-xs text-stone-400 block mt-0.5">
                All expense entries, categories, dates & notes (.xlsx)
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCustomersExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-[#0B0A09] hover:border-orange-500/40 border border-stone-800 text-[#FAF3E0] text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Customer Directory (Excel)</span>
              <span className="text-xs text-stone-400 block mt-0.5">
                Phones, loyalty cards, visits & spend (.xlsx)
              </span>
            </div>
          </button>

          <div className="p-4 rounded-xl bg-[#0B0A09] border border-stone-800 flex flex-col justify-between gap-2.5">
            <span className="text-xs font-bold text-stone-300">
              JSON Snapshot & Quick CSV
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCloudJson}
                disabled={isExporting}
                className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => exportOrdersToCSV(recentOrders)}
                className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-semibold text-stone-200"
              >
                Orders CSV
              </button>
              <button
                type="button"
                onClick={() => exportTopItemsToCSV(topSellingItems)}
                className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-semibold text-stone-200"
              >
                Dishes CSV
              </button>
              <button
                type="button"
                onClick={printReportPage}
                className="p-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200"
                title="Print View"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>
    </section>
  );
};
