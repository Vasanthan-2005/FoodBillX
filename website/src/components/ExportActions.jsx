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
        )} total cloud records across all sheets).`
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
    } catch (err) {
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
    { label: 'Categories', value: counts.categories ?? 0 },
    { label: 'Expense Cats', value: counts.expenseCategories ?? 0 },
  ];

  return (
    <section className="space-y-6 mb-12 no-print">
      {/* Live Cloud Data Inventory */}
      <div className="app-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Cloud className="w-5 h-5 text-orange-600" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Cloud Backup Inventory
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 text-center"
            >
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                {item.label}
              </span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5 block">
                {formatNumber(item.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Export Downloads */}
      <div className="app-card p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Download className="w-5 h-5 text-orange-600" />
            <span>Download Reports & Full Backups</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every record synced from your mobile app (Orders, Expenses, Customers, Menu, Budgets & Settings) is available below
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => exportBusinessReportPDF({ analytics, settings, periodLabel })}
            className="p-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-left flex items-start gap-3 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Business Report (PDF)</span>
              <span className="text-xs text-orange-100 block mt-0.5">
                Sales, expenses, net profit & top dishes for {periodLabel}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleFullCloudExcelBackup}
            disabled={isExporting}
            className="p-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white shadow-sm text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Full Store Backup (Excel)</span>
              <span className="text-xs text-slate-300 dark:text-indigo-100 block mt-0.5">
                All 8 sheets: Orders, Expenses, Customers, Menu, Budgets & Settings
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleOrdersExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Order History (Excel)</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                Bills with exact order timings, items & totals (.xlsx)
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleExpensesExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Expenses Ledger (Excel)</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                All expense entries, categories, dates & notes (.xlsx)
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCustomersExcel}
            disabled={isExporting}
            className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-left flex items-start gap-3 transition-colors disabled:opacity-50"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold block">Customer List (Excel)</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                Phones, loyalty cards, visits & spend (.xlsx)
              </span>
            </div>
          </button>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-2.5">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              JSON Restore & Quick CSV
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCloudJson}
                disabled={isExporting}
                className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => exportOrdersToCSV(recentOrders)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-100"
              >
                Orders CSV
              </button>
              <button
                type="button"
                onClick={() => exportTopItemsToCSV(topSellingItems)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-100"
              >
                Dishes CSV
              </button>
              <button
                type="button"
                onClick={printReportPage}
                className="p-2 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-100"
                title="Print View"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>
    </section>
  );
};
