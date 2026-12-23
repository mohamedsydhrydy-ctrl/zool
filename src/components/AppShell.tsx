import React, { useState } from 'react';
import {
  LayoutDashboard,
  Target,
  CalendarDays,
  CheckSquare,
  GraduationCap,
  Briefcase,
  Wallet,
  HeartPulse,
  Compass,
  GitCompare,
  CalendarRange,
  Menu,
  X,
  Settings,
  Sun,
  Moon,
  Globe,
} from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { navLabels } from '../i18n/translations';
import { NavSection } from '../types';
import { SettingsModal } from './SettingsModal';
import { GlobalPeriodSelector } from './GlobalPeriodSelector';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';
import { formatPeriodLabel } from '../utils/period';

const NAV_ITEMS: Array<{ id: NavSection; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'goals', icon: Target },
  { id: 'planner', icon: CalendarDays },
  { id: 'habits', icon: CheckSquare },
  { id: 'career', icon: GraduationCap },
  { id: 'projects', icon: Briefcase },
  { id: 'finance', icon: Wallet },
  { id: 'health', icon: HeartPulse },
  { id: 'review', icon: Compass },
  { id: 'compare', icon: GitCompare },
  { id: 'years', icon: CalendarRange },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    t,
    activeSection,
    setActiveSection,
    period,
    updateSettings,
    setSettingsOpen,
    toast,
  } = useLifeOS();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const lang = state.settings.language;

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] border-e border-subtle">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-subtle shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-start cursor-pointer min-w-0"
        >
          <span className="w-7 h-7 rounded-lg brand-mark-gradient flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm">
            H
          </span>
          <span className="font-semibold text-[15px] tracking-tight text-[var(--text-primary)] truncate whitespace-nowrap">
            {t.appName}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          aria-label={t.close}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                isActive
                  ? 'nav-active-pill'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{navLabels[id][lang]}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls */}
      <div className="p-3 border-t border-subtle space-y-1 shrink-0">
        <PWAInstallButton lang={lang} variant="sidebar" />
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer min-h-[40px]"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.settings}</span>
        </button>
        <div className="px-3 pt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="truncate">{state.settings.userName || t.subtitle}</span>
          <span className="font-data shrink-0">{formatPeriodLabel(period, lang, state.settings.weekStartsOn)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-64 max-w-[82vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-subtle">
          <div className="h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 -ms-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                aria-label={lang === 'ar' ? 'فتح القائمة' : 'Open menu'}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-[var(--text-muted)] hidden sm:inline whitespace-nowrap">
                  {t.appName}
                </span>
                <span className="text-[var(--text-muted)] hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-[var(--text-primary)] truncate whitespace-nowrap">
                  {navLabels[activeSection][lang]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton lang={lang} variant="header" />
              <button
                type="button"
                onClick={() => updateSettings({ language: lang === 'en' ? 'ar' : 'en' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-subtle transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
                aria-label={t.language}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
                }
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-subtle transition-colors cursor-pointer"
                aria-label={state.settings.theme === 'dark' ? t.lightMode : t.darkMode}
              >
                {state.settings.theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Global Multi-Year Period Selector Bar */}
          <div className="px-4 sm:px-6 lg:px-8 py-2 border-t border-subtle/60 bg-[var(--bg-canvas)]/80">
            <GlobalPeriodSelector />
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div key={activeSection} className="animate-view-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Settings & Backup Modal */}
      <SettingsModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 end-5 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg border animate-view-enter ${
            toast.tone === 'error'
              ? 'bg-rose-950/95 text-rose-100 border-rose-800'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-strong'
          }`}
        >
          {toast.message}
        </div>
      )}
      {/* Offline Status Banner */}
      <OfflineIndicator lang={lang} />
    </div>
  );
}
