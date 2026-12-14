import React, { Suspense, lazy, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, ShoppingBag, ShieldCheck, UserCheck, Flame } from 'lucide-react';
import { Sidebar, NAV_ITEMS } from './components/Sidebar';
import { RoleAuthModal } from './components/RoleAuthModal';
import { ReceiptPrintModal } from './components/ReceiptPrintModal';
import { DateFilter } from './components/DateFilter';
import { OverviewCards } from './components/OverviewCards';
import { RevenueChart } from './components/RevenueChart';
import { PaymentBreakdown } from './components/PaymentBreakdown';
import { ExpensesSummaryCard } from './components/ExpensesSummaryCard';
import { LatestOrdersPreview } from './components/LatestOrdersPreview';
import { TopSellingItems } from './components/TopSellingItems';
import { PeakHoursChart } from './components/PeakHoursChart';
import { CustomerInsights } from './components/CustomerInsights';
import { PosTerminal } from './components/PosTerminal';
import { RecentOrdersTable } from './components/RecentOrdersTable';
import { MenuManagement } from './components/MenuManagement';
import { ExpensesPage } from './components/ExpensesPage';
import { CustomersManagement } from './components/CustomersManagement';
import { SettingsManagement } from './components/SettingsManagement';
import { SkeletonCard, SkeletonChart } from './components/SkeletonLoader';
import { useReportsData } from './hooks/useReportsData';
import { reportsService } from './services/reportsService';

const DashboardHero = lazy(() =>
  import('./components/DashboardHero').then((m) => ({ default: m.DashboardHero }))
);
const ExportActions = lazy(() =>
  import('./components/ExportActions').then((m) => ({ default: m.ExportActions }))
);

const queryClient = new QueryClient();

function formatSlicerLabel(period, refDate, customRange) {
  if (period === 'allTime') return 'All Time';
  if (period === 'custom' && customRange.startDate && customRange.endDate) {
    return `${customRange.startDate} to ${customRange.endDate}`;
  }
  if (period === 'yearly') return `${refDate.getFullYear()}`;
  if (period === 'monthly') {
    return refDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }
  if (period === 'weekly') {
    const day = refDate.getDay();
    const diffToMon = day === 0 ? 6 : day - 1;
    const mon = new Date(refDate);
    mon.setDate(refDate.getDate() - diffToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `${fmt(mon)} – ${fmt(sun)} ${sun.getFullYear()}`;
  }
  return refDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isSameCalendarDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function MainPlatform() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [role, setRole] = useState(() => {
    try {
      return localStorage.getItem('hb_terminal_role') === 'cashier' ? 'cashier' : 'admin';
    } catch {
      return 'admin';
    }
  });
  const [operatorName, setOperatorName] = useState(() => {
    try {
      return localStorage.getItem('hb_role_operator') || 'Outlet Owner';
    } catch {
      return 'Outlet Owner';
    }
  });
  const [roleModalState, setRoleModalState] = useState({
    open: false,
    pendingTab: null,
    pendingLabel: '',
  });
  const [receiptOrder, setReceiptOrder] = useState(null);

  const [currentPeriod, setCurrentPeriod] = useState('monthly');
  const [refDate, setRefDate] = useState(() => new Date());
  const [customRange, setCustomRange] = useState({ startDate: '', endDate: '' });

  const isAdmin = role === 'admin';

  const handleRoleChange = (nextRole, nextOperator) => {
    setRole(nextRole);
    setOperatorName(nextOperator || (nextRole === 'admin' ? 'Outlet Owner' : 'Front Desk'));
    try {
      localStorage.setItem('hb_terminal_role', nextRole);
      localStorage.setItem('hb_role_operator', nextOperator || '');
    } catch {}
    if (nextRole === 'admin' && roleModalState.pendingTab) {
      setActiveTab(roleModalState.pendingTab);
    } else if (nextRole === 'cashier' && (activeTab === 'expenses' || activeTab === 'reports')) {
      setActiveTab('pos');
    }
  };

  const requestAdminUnlock = (label = '', targetTab = null) => {
    setRoleModalState({
      open: true,
      pendingTab: targetTab,
      pendingLabel: label,
    });
  };

  const handleSelectTab = (tabId, isLocked) => {
    if (isLocked) {
      const item = NAV_ITEMS.find((n) => n.id === tabId);
      requestAdminUnlock(item?.label || 'Admin Module', tabId);
      return;
    }
    setActiveTab(tabId);
  };

  const filterParams = useMemo(
    () => ({
      period: currentPeriod,
      refDate: refDate.toISOString(),
      ...(currentPeriod === 'custom' && customRange.startDate && customRange.endDate
        ? customRange
        : {}),
    }),
    [currentPeriod, refDate, customRange]
  );

  const {
    analytics,
    settings,
    syncStatus,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
    socketConnected,
  } = useReportsData(filterParams);

  const markReceiptPaidMutation = useMutation({
    mutationFn: (order) =>
      reportsService.updateOrder(order._id, { paymentStatus: 'paid' }),
    onSuccess: (updated) => {
      if (updated) setReceiptOrder(updated);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['syncStatus'] });
    },
  });

  const availableMonths = analytics?.availableMonths || [];

  const availableMonthStarts = useMemo(
    () =>
      availableMonths
        .map((ym) => {
          const [y, m] = String(ym).split('-').map(Number);
          return y && m ? new Date(y, m - 1, 1) : null;
        })
        .filter(Boolean)
        .sort((a, b) => a - b),
    [availableMonths]
  );

  const availableYears = useMemo(() => {
    const set = new Set(availableMonthStarts.map((d) => d.getFullYear()));
    return Array.from(set).sort((a, b) => a - b);
  }, [availableMonthStarts]);

  const handlePeriodChange = (period) => {
    setCurrentPeriod(period);
    setRefDate(new Date());
  };

  const handleStepPeriod = (delta) => {
    if (currentPeriod === 'monthly' && availableMonthStarts.length > 0) {
      const currStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
      if (delta < 0) {
        const prev = availableMonthStarts.filter((d) => d < currStart);
        if (prev.length > 0) setRefDate(prev[prev.length - 1]);
      } else {
        const now = new Date();
        const currRealMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const next = availableMonthStarts.filter((d) => d > currStart && d <= currRealMonth);
        if (next.length > 0) setRefDate(next[0]);
      }
      return;
    }

    if (currentPeriod === 'yearly' && availableYears.length > 0) {
      const y = refDate.getFullYear();
      if (delta < 0) {
        const prev = availableYears.filter((yr) => yr < y);
        if (prev.length > 0) setRefDate(new Date(prev[prev.length - 1], 0, 1));
      } else {
        const next = availableYears.filter((yr) => yr > y && yr <= new Date().getFullYear());
        if (next.length > 0) setRefDate(new Date(next[0], 0, 1));
      }
      return;
    }

    const next = new Date(refDate);
    if (currentPeriod === 'daily') next.setDate(next.getDate() + delta);
    else if (currentPeriod === 'weekly') next.setDate(next.getDate() + delta * 7);
    else if (currentPeriod === 'monthly') next.setMonth(next.getMonth() + delta);
    else if (currentPeriod === 'yearly') next.setFullYear(next.getFullYear() + delta);
    setRefDate(next);
  };

  const canStepPrev = useMemo(() => {
    if (currentPeriod === 'allTime' || currentPeriod === 'custom') return false;
    if (availableMonthStarts.length === 0) return true;
    const earliest = availableMonthStarts[0];
    if (currentPeriod === 'monthly') {
      const currStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
      return availableMonthStarts.some((d) => d < currStart);
    }
    if (currentPeriod === 'yearly') {
      return availableYears.some((yr) => yr < refDate.getFullYear());
    }
    const dayStart = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    return dayStart > earliest;
  }, [currentPeriod, refDate, availableMonthStarts, availableYears]);

  const canStepNext = useMemo(() => {
    const now = new Date();
    if (currentPeriod === 'daily') return !isSameCalendarDay(refDate, now) && refDate < now;
    if (currentPeriod === 'monthly') {
      const currStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
      const realMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      if (availableMonthStarts.length > 0) {
        return availableMonthStarts.some((d) => d > currStart && d <= realMonth);
      }
      return currStart < realMonth;
    }
    if (currentPeriod === 'yearly') {
      if (availableYears.length > 0) {
        return availableYears.some((yr) => yr > refDate.getFullYear() && yr <= now.getFullYear());
      }
      return refDate.getFullYear() < now.getFullYear();
    }
    if (currentPeriod === 'weekly') return refDate < now;
    return false;
  }, [currentPeriod, refDate, availableMonthStarts, availableYears]);

  const periodLabel = useMemo(
    () => formatSlicerLabel(currentPeriod, refDate, customRange),
    [currentPeriod, refDate, customRange]
  );

  const showDateFilter =
    activeTab === 'overview' ||
    activeTab === 'orders' ||
    activeTab === 'expenses' ||
    activeTab === 'reports';

  const activeNavItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const businessName = settings?.businessName || 'Honeymoon Briyani';

  return (
    <div className="min-h-screen flex bg-[#0B0A09] text-[#FAF3E0]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        role={role}
        operatorName={operatorName}
        onOpenRoleModal={() => requestAdminUnlock('', null)}
        pendingBillsCount={analytics?.kpis?.pendingBillsCount || 0}
        socketConnected={socketConnected}
        isFetching={isFetching}
        onRefresh={refetch}
        businessName={businessName}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Utility Bar */}
        <header className="no-print sticky top-0 z-20 hb-panel border-b border-amber-500/15 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-200 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden w-8 h-8 rounded-lg bg-gradient-to-br from-[#F97316] to-[#92400E] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-[#FAF3E0]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#FAF3E0] truncate">
                {activeNavItem.label}
              </h1>
              <p className="text-[11px] text-stone-400 truncate hidden sm:block">
                {businessName} • {periodLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab !== 'pos' && (
              <button
                type="button"
                onClick={() => setActiveTab('pos')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-[#FAF3E0] text-xs font-semibold flex items-center gap-1.5 shadow shadow-orange-950/60"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>New Bill</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => requestAdminUnlock('', null)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isAdmin
                  ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300 hover:bg-emerald-950/70'
                  : 'bg-amber-950/40 border-amber-500/30 text-amber-300 hover:bg-amber-950/70'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isAdmin ? 'Admin' : 'Cashier'}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {isError && (
            <div className="no-print p-4 mb-6 rounded-2xl border border-rose-500/35 bg-rose-950/40 text-rose-200 text-xs font-semibold flex items-center justify-between gap-3">
              <span>Unable to reach cloud backend server: {error?.message}</span>
              <button
                type="button"
                onClick={refetch}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shrink-0"
              >
                Retry Connection
              </button>
            </div>
          )}

          {showDateFilter && (
            <DateFilter
              currentPeriod={currentPeriod}
              refDate={refDate}
              periodLabel={periodLabel}
              canStepPrev={canStepPrev}
              canStepNext={canStepNext}
              isCurrentToday={isSameCalendarDay(refDate, new Date())}
              availableMonths={availableMonths}
              onPeriodChange={handlePeriodChange}
              onStepPeriod={handleStepPeriod}
              onSelectDate={(d) => setRefDate(d)}
              onJumpToday={() => setRefDate(new Date())}
              onCustomRangeChange={(startDate, endDate) => {
                setCustomRange({ startDate, endDate });
                setCurrentPeriod('custom');
              }}
            />
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <Suspense fallback={<div className="hb-hero-surface rounded-3xl h-[340px] mb-7 animate-pulse" />}>
                    <DashboardHero
                      analytics={analytics}
                      settings={settings}
                      onOpenPos={() => setActiveTab('pos')}
                      onOpenOrders={() => setActiveTab('orders')}
                    />
                  </Suspense>

                  {isLoading ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-8">
                          <SkeletonChart />
                        </div>
                        <div className="lg:col-span-4">
                          <SkeletonChart />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <OverviewCards
                        kpis={analytics?.kpis}
                        customerInsights={analytics?.customerInsights}
                        onOpenOrders={() => setActiveTab('orders')}
                        onOpenExpenses={() => handleSelectTab('expenses', !isAdmin)}
                        onOpenCustomers={() => setActiveTab('customers')}
                      />

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-8">
                          <RevenueChart dailyTrend={analytics?.dailyTrend} />
                        </div>
                        <div className="lg:col-span-4">
                          <PaymentBreakdown paymentBreakdown={analytics?.paymentBreakdown} />
                        </div>

                        <div className="lg:col-span-6">
                          <LatestOrdersPreview
                            recentOrders={analytics?.recentOrders}
                            onOpenAllOrders={() => setActiveTab('orders')}
                            onSelectOrder={(ord) => setReceiptOrder(ord)}
                          />
                        </div>
                        <div className="lg:col-span-6">
                          <ExpensesSummaryCard
                            expenseBreakdown={analytics?.expenseBreakdown}
                            kpis={analytics?.kpis}
                            onOpenExpenses={() => handleSelectTab('expenses', !isAdmin)}
                          />
                        </div>

                        <div className="lg:col-span-4">
                          <TopSellingItems topSellingItems={analytics?.topSellingItems} />
                        </div>
                        <div className="lg:col-span-4">
                          <PeakHoursChart hourlyData={analytics?.hourlyData} />
                        </div>
                        <div className="lg:col-span-4">
                          <CustomerInsights customerInsights={analytics?.customerInsights} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'pos' && (
                <PosTerminal
                  settings={settings}
                  onOrderCreated={(order) => setReceiptOrder(order)}
                />
              )}

              {activeTab === 'orders' && (
                <RecentOrdersTable
                  filterParams={filterParams}
                  settings={settings}
                  fallbackOrders={analytics?.recentOrders}
                  isAdmin={isAdmin}
                  onOpenReceipt={(order) => setReceiptOrder(order)}
                  onRequireAdmin={(label) => requestAdminUnlock(label, null)}
                />
              )}

              {activeTab === 'menu' && (
                <MenuManagement
                  isAdmin={isAdmin}
                  onRequireAdmin={(label) => requestAdminUnlock(label, null)}
                />
              )}

              {activeTab === 'customers' && (
                <CustomersManagement
                  isAdmin={isAdmin}
                  onRequireAdmin={(label) => requestAdminUnlock(label, null)}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesPage
                  filterParams={filterParams}
                  analytics={analytics}
                  settings={settings}
                />
              )}

              {activeTab === 'reports' && (
                <Suspense fallback={<SkeletonChart />}>
                  <ExportActions
                    analytics={analytics}
                    settings={settings}
                    syncStatus={syncStatus}
                    periodLabel={periodLabel}
                  />
                </Suspense>
              )}

              {activeTab === 'settings' && (
                <SettingsManagement
                  settings={settings}
                  role={role}
                  operatorName={operatorName}
                  onOpenRoleModal={(label) => requestAdminUnlock(label || '', null)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="no-print text-center text-xs text-stone-500 py-5 border-t border-amber-500/10 mt-auto">
          <p>{businessName} • Restaurant Billing, Operations & Live Cloud Backup Platform</p>
        </footer>
      </div>

      {/* Shared Modals */}
      <RoleAuthModal
        isOpen={roleModalState.open}
        onClose={() => setRoleModalState({ open: false, pendingTab: null, pendingLabel: '' })}
        currentRole={role}
        pendingTargetLabel={roleModalState.pendingLabel}
        onRoleChange={handleRoleChange}
      />

      <ReceiptPrintModal
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
        onMarkPaid={(ord) => markReceiptPaidMutation.mutate(ord)}
        isUpdatingPayment={markReceiptPaidMutation.isPending}
      />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MainPlatform />
    </QueryClientProvider>
  );
}
