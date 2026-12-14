import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingBag,
  Receipt,
  UtensilsCrossed,
  Wallet,
  Users,
  FileBarChart2,
  Settings,
  ShieldCheck,
  UserCheck,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Flame,
  RefreshCw,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', section: 'Core', icon: LayoutDashboard, adminOnly: false },
  { id: 'pos', label: 'POS Billing', section: 'Core', icon: ShoppingBag, adminOnly: false, highlight: true },
  { id: 'orders', label: 'Orders & Bills', section: 'Operations', icon: Receipt, adminOnly: false },
  { id: 'menu', label: 'Menu & Categories', section: 'Operations', icon: UtensilsCrossed, adminOnly: false },
  { id: 'customers', label: 'Customers', section: 'Operations', icon: Users, adminOnly: false },
  { id: 'expenses', label: 'Expenses & Budget', section: 'Management', icon: Wallet, adminOnly: true },
  { id: 'reports', label: 'Reports & Backups', section: 'Management', icon: FileBarChart2, adminOnly: true },
  { id: 'settings', label: 'Settings & Access', section: 'System', icon: Settings, adminOnly: false },
];

export const Sidebar = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  role,
  operatorName,
  onOpenRoleModal,
  pendingBillsCount = 0,
  socketConnected = false,
  isFetching = false,
  onRefresh,
  businessName = 'Honeymoon Briyani',
}) => {
  const isAdmin = role === 'admin';

  const renderNavContent = (isMobile = false) => {
    const sections = ['Core', 'Operations', 'Management', 'System'];
    const showLabels = isMobile || !collapsed;

    return (
      <div className="flex flex-col h-full bg-[#100E0C] border-r border-amber-500/15 select-none">
        {/* Brand Header */}
        <div className={`flex items-center justify-between px-4 py-4 border-b border-amber-500/12 ${!showLabels ? 'justify-center px-2' : ''}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#92400E] flex items-center justify-center shadow-lg shadow-orange-950/60 border border-amber-300/30 shrink-0">
              <Flame className="w-5 h-5 text-[#FAF3E0]" />
            </div>
            {showLabels && (
              <div className="min-w-0">
                <p className="font-display font-bold text-sm tracking-tight text-[#FAF3E0] truncate">
                  {businessName}
                </p>
                <p className="text-[11px] font-medium text-amber-400/80 uppercase tracking-wider truncate">
                  Culinary POS Suite
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-2 rounded-lg text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/70 transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            showLabels && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-lg text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/70 transition-colors"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {!isMobile && !showLabels && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded-lg text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/70 transition-colors"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {sections.map((section) => {
            const items = NAV_ITEMS.filter((i) => i.section === section);
            return (
              <div key={section}>
                {showLabels && (
                  <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                    {section}
                  </p>
                )}
                <div className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const isLocked = item.adminOnly && !isAdmin;
                    const showPendingBadge = item.id === 'orders' && pendingBillsCount > 0;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id, isLocked);
                          if (isMobile) onCloseMobile();
                        }}
                        title={!showLabels ? item.label : undefined}
                        className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                          isActive
                            ? 'text-[#FAF3E0]'
                            : item.highlight
                              ? 'text-orange-300 hover:text-[#FAF3E0] hover:bg-orange-500/12 border border-orange-500/20'
                              : 'text-stone-400 hover:text-[#FAF3E0] hover:bg-stone-800/50'
                        } ${!showLabels ? 'justify-center px-2' : ''}`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId={isMobile ? 'nav-pill-mobile' : 'nav-pill-desktop'}
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#EA580C]/90 to-[#D97706]/80 border border-amber-300/25 shadow-md shadow-orange-950/60"
                          />
                        )}
                        <Icon className={`relative z-10 w-4 h-4 shrink-0 ${isActive ? 'text-[#FAF3E0]' : item.highlight ? 'text-[#F97316]' : ''}`} />
                        {showLabels && (
                          <>
                            <span className="relative z-10 flex-1 text-left truncate">{item.label}</span>
                            {isLocked && (
                              <Lock className="relative z-10 w-3.5 h-3.5 text-amber-500/70 shrink-0" />
                            )}
                            {showPendingBadge && !isLocked && (
                              <span
                                className={`relative z-10 px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                                  isActive
                                    ? 'bg-black/30 text-[#FAF3E0]'
                                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                }`}
                              >
                                {pendingBillsCount}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer Role & Live Sync Controls */}
        <div className="p-3 border-t border-amber-500/12 space-y-2">
          <button
            type="button"
            onClick={() => {
              onOpenRoleModal();
              if (isMobile) onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${
              isAdmin
                ? 'bg-emerald-950/40 border-emerald-500/25 text-emerald-300 hover:bg-emerald-950/60'
                : 'bg-amber-950/40 border-amber-500/25 text-amber-300 hover:bg-amber-950/60'
            } ${!showLabels ? 'justify-center' : ''}`}
            title="Switch Admin / Cashier role"
          >
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <UserCheck className="w-4 h-4 shrink-0 text-amber-400" />
            )}
            {showLabels && (
              <div className="flex-1 min-w-0 text-left">
                <p className="text-xs font-semibold truncate">
                  {isAdmin ? 'Admin / Owner' : 'Cashier Mode'}
                </p>
                <p className="text-[10px] text-stone-400 truncate">
                  {operatorName || (isAdmin ? 'Full Access' : 'POS Terminal Lock')}
                </p>
              </div>
            )}
          </button>

          {showLabels && (
            <div className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-stone-900/60 border border-stone-800/80 text-[11px]">
              <span className="flex items-center gap-1.5 text-stone-400">
                <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-stone-500'}`} />
                {socketConnected ? 'Live Cloud Sync' : 'HTTP Sync'}
              </span>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isFetching}
                className="text-amber-400 hover:text-amber-300 disabled:opacity-50 p-1 rounded"
                title="Refresh cloud data"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Rail */}
      <aside
        className={`no-print hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative w-[272px] max-w-[85vw] h-full z-10"
            >
              {renderNavContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
