import React, { useState } from 'react';
import {
  LayoutDashboard,
  Sliders,
  Trophy,
  Users,
  ReceiptText,
  FileClock,
  Dices,
  ShieldCheck,
  Power,
  RefreshCw,
  LogOut,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

const NAV_SECTIONS = [
  {
    heading: 'Analytics',
    items: [
      { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
      { id: 'rounds', label: 'Rounds & RNG', icon: Dices },
      { id: 'ledger', label: 'Bet & Spin Ledger', icon: ReceiptText },
    ],
  },
  {
    heading: 'Profit & Pool',
    items: [
      { id: 'profit', label: 'House Profit Control', icon: Sliders },
      { id: 'jackpot', label: 'Grand Jackpot & Pool', icon: Trophy },
    ],
  },
  {
    heading: 'Operations',
    items: [
      { id: 'players', label: 'Players & Balances', icon: Users },
      { id: 'audit', label: 'Audit Trail', icon: FileClock },
    ],
  },
];

export default function AdminLayout({
  activePage,
  onNavigate,
  dashboard,
  saving,
  statusBanner,
  onToggleGame,
  onRefresh,
  onLogout,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const playerTableUrl =
    typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:5174`
      : 'http://localhost:5174';

  const handleSelectPage = (pageId) => {
    onNavigate(pageId);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Brand Header */}
        <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-slate-900 truncate">Mermaid Slot</div>
                <div className="text-[11px] text-slate-500 truncate">Admin Console</div>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCompact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.heading}>
              {!isCompact && (
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {section.heading}
                </div>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectPage(item.id)}
                      title={isCompact ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition relative ${
                        isCompact ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-200 space-y-2.5">
          {!isCompact && dashboard && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Net House Profit
              </div>
              <div
                className={`text-sm font-black mt-0.5 tabular-nums ${
                  Number(dashboard.netHouseProfit || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                ₹{formatINR(dashboard.netHouseProfit)}
              </div>
            </div>
          )}

          <a
            href={playerTableUrl}
            target="_blank"
            rel="noreferrer"
            title="Open Player Table"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-indigo-600 transition"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            {!isCompact && <span>Open Player Table</span>}
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* Desktop Sticky Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-slate-200 bg-white shrink-0 transition-all duration-200 ${
          collapsed ? 'lg:w-[74px]' : 'lg:w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full bg-white border-r border-slate-200 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase border ${
                dashboard?.gameActive
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {dashboard?.gameActive ? 'Table Live' : 'Table Paused'}
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              Target Margin:{' '}
              <span className="text-indigo-600 font-bold">
                {Number(dashboard?.targetProfitMarginPercent || 0).toFixed(1)}%
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onToggleGame}
              disabled={saving}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition ${
                dashboard?.gameActive
                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {dashboard?.gameActive ? 'Pause Game' : 'Resume Game'}
              </span>
            </button>

            <button
              onClick={onRefresh}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-semibold text-slate-700 hover:text-rose-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Status Banner */}
        {statusBanner && (
          <div className="px-4 sm:px-6 pt-3">
            <div
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                statusBanner.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              {statusBanner.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
          </div>
        )}

        {/* Page Body */}
        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1">{children}</main>
      </div>
    </div>
  );
}
