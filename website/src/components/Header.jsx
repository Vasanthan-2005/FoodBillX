import React from 'react';
import {
  Utensils,
  RefreshCw,
  Cloud,
  LayoutDashboard,
  Receipt,
  Wallet,
  UtensilsCrossed,
  Users,
  Download,
  Sun,
  Moon,
} from 'lucide-react';
import { formatDate, formatNumber } from '../utils/formatters';

const NAV_TABS = [
  { id: 'reports', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: Receipt, countKey: 'orders' },
  { id: 'expenses', label: 'Expenses', icon: Wallet, countKey: 'expenses' },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed, countKey: 'menuItems' },
  { id: 'customers', label: 'Customers', icon: Users, countKey: 'customers' },
  { id: 'export', label: 'Reports & Backup', icon: Download },
];

export const Header = ({
  settings,
  syncStatus,
  isFetching,
  socketConnected,
  onRefresh,
  activeTab,
  onTabChange,
  isDark,
  onToggleTheme,
}) => {
  const shopName = settings?.businessName || 'HMB Bills';
  const totalCloudRecords = syncStatus?.totalRecords ?? 0;
  const counts = syncStatus?.counts || {};
  const lastSynced = syncStatus?.lastSyncedAt;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-3 mb-6 no-print">
      <div className="max-w-7xl mx-auto flex flex-col gap-3">
        {/* Top Brand + Cloud Status + Actions Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center shadow-sm shrink-0">
              <Utensils className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {shopName}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  <span
                    className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${
                      socketConnected ? 'animate-pulse' : ''
                    }`}
                  />
                  {socketConnected ? 'Live Sync Active' : 'Cloud Connected'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings?.address
                  ? `${settings.address}${settings?.phone ? ` • ${settings.phone}` : ''}`
                  : 'Restaurant Sales, Orders, Expenses & Customer Backup Portal'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300"
              title="Last data upload received from your POS app"
            >
              <Cloud className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
              <span>
                {lastSynced ? `Synced ${formatDate(lastSynced)}` : 'Waiting for initial push'}
              </span>
              {totalCloudRecords > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-[11px] tabular-nums border border-slate-200 dark:border-slate-600">
                  {formatNumber(totalCloudRecords)} records
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Clean Scrollable Tab Navigation */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            const badgeCount = tab.countKey ? counts[tab.countKey] : null;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                  selected
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {typeof badgeCount === 'number' && badgeCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      selected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {formatNumber(badgeCount)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
