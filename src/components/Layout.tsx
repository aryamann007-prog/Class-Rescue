import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarClock,
  Sparkles,
  History,
  Bell,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCircle2,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Menu,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { DEPARTMENT_INFO } from '../shared/initialData';
import { ActivePage } from '../shared/types';

const NAV_ITEMS: Array<{
  id: ActivePage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: boolean;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'timetable', label: 'Live Timetable', icon: CalendarClock },
  { id: 'disruption-centre', label: 'AI Disruption Centre', icon: Sparkles },
  { id: 'history', label: 'Change History', icon: History },
  { id: 'notifications', label: 'Notifications', icon: Bell, badge: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activePage, setActivePage, notifications, aiHealth, toast, dismissToast } =
    useClassRescue();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleNav = (id: ActivePage) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex hero-glow">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-navy-900/95 border-r border-slate-800/80 backdrop-blur-xl flex flex-col transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold text-base tracking-tight text-white truncate">
                  ClassRescue
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  AIgnite 2026
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/20 to-indigo-600/20 text-white border border-indigo-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                } ${collapsed ? 'justify-center px-2' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-indigo-400' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                {!collapsed && item.badge && notifications.length > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {notifications.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom AI Engine Badge */}
        <div className="p-3 border-t border-slate-800/80">
          <div
            className={`rounded-xl p-3 bg-navy-850/90 border border-slate-800/80 ${
              collapsed ? 'flex justify-center p-2' : ''
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  aiHealth.online
                    ? aiHealth.aiMode === 'gemini'
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                      : 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.7)]'
                    : 'bg-amber-400'
                }`}
              />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-200 truncate">
                    {aiHealth.aiMode === 'gemini'
                      ? 'Gemini AI Connected'
                      : 'Local NLP Fallback'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {aiHealth.aiMode === 'gemini'
                      ? aiHealth.geminiModel || 'gemini-2.5-flash'
                      : 'Add GEMINI_API_KEY in .env'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-8 bg-navy-950/80 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white truncate">
                  {DEPARTMENT_INFO.college}
                </span>
                <span className="hidden sm:inline text-slate-600">•</span>
                <span className="hidden sm:inline text-sm text-slate-400 truncate">
                  {DEPARTMENT_INFO.department}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block">
                When schedules break, we rescue the day.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
              <CalendarClock className="w-3.5 h-3.5 text-indigo-400" />
              <span>{todayFormatted}</span>
            </div>
            <div className="flex items-center gap-2.5 pl-3 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-medium text-slate-200">Timetable Coordinator</div>
                <div className="text-[11px] text-slate-500">Admin Access</div>
              </div>
              <div className="w-9 h-9 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                <UserCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
                : toast.type === 'error'
                  ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                  : 'bg-slate-900/95 border-slate-700 text-slate-100'
            }`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400 shrink-0" />}
            <span className="text-sm font-medium">{toast.message}</span>
            <button onClick={dismissToast} className="ml-1 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
