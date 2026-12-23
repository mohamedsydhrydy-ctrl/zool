import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppSettings, DateRange, LifeOSState, NavSection, PeriodFilter } from '../types';
import {
  clearStoredState,
  createEmptyState,
  createYearWorkspace,
  loadState,
  saveState,
} from './storage';
import { getTranslations, Translations } from '../i18n/translations';
import {
  extractYearsFromState,
  getDefaultDateForPeriod,
  getRealCurrentYear,
  getSelectableYears,
  getTodayISOString,
  isDateInRange,
  resolvePeriodRange,
} from '../utils/period';

interface LifeOSContextValue {
  state: LifeOSState;
  t: Translations;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  period: PeriodFilter;
  setPeriod: (next: PeriodFilter) => void;
  periodRange: DateRange;
  activeYear: number;
  availableYears: number[];
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  updateState: (updater: (prev: LifeOSState) => LifeOSState) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  replaceAllState: (next: LifeOSState) => void;
  resetAllData: () => void;
  ensureYearWorkspace: (year: number, theme?: string) => void;
  toggleArchiveYear: (year: number) => void;
  toast: { message: string; tone: 'success' | 'error' } | null;
  showToast: (message: string, tone?: 'success' | 'error') => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

function computeInitialPeriod(initialState: LifeOSState): PeriodFilter {
  const realYear = getRealCurrentYear();
  const dataYears = extractYearsFromState(initialState);
  // If user has legacy records exclusively in 2027 (or another year) and none in realYear,
  // start on that year so existing data is immediately visible.
  const hasRealYearData = dataYears.includes(realYear);
  const startYear = hasRealYearData
    ? realYear
    : dataYears.length > 0
    ? dataYears[0]
    : realYear;
  return { mode: 'year', year: startYear, quarter: 1, month: 1, weekAnchor: getTodayISOString() };
}

export function LifeOSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LifeOSState>(() => loadState());
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [period, setPeriodState] = useState<PeriodFilter>(() => computeInitialPeriod(state));
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDefaultDateForPeriod(computeInitialPeriod(state), state.settings.weekStartsOn)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const periodRange = useMemo(
    () => resolvePeriodRange(period, state.settings.weekStartsOn),
    [period, state.settings.weekStartsOn]
  );

  const availableYears = useMemo(() => getSelectableYears(state, true), [state]);
  const activeYear = period.year;

  const setPeriod = useCallback(
    (next: PeriodFilter) => {
      setPeriodState(next);
      const nextRange = resolvePeriodRange(next, state.settings.weekStartsOn);
      setSelectedDate((curr) =>
        isDateInRange(curr, nextRange)
          ? curr
          : getDefaultDateForPeriod(next, state.settings.weekStartsOn)
      );
    },
    [state.settings.weekStartsOn]
  );

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const ok = saveState(state);
    if (!ok) {
      const msg =
        state.settings.language === 'ar'
          ? 'تعذر الحفظ في التخزين المحلي. يرجى تصدير نسخة احتياطية JSON.'
          : 'Could not save to local storage (storage full or unavailable). Please export a JSON backup.';
      setToast({ message: msg, tone: 'error' });
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = state.settings.language === 'ar' ? 'rtl' : 'ltr';
    root.lang = state.settings.language;
  }, [state.settings.theme, state.settings.language]);

  const updateState = useCallback((updater: (prev: LifeOSState) => LifeOSState) => {
    setState((prev) => updater(prev));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const replaceAllState = useCallback((next: LifeOSState) => {
    setState(next);
  }, []);

  const resetAllData = useCallback(() => {
    clearStoredState();
    setState((prev) => {
      const fresh = createEmptyState();
      fresh.settings = { ...prev.settings };
      return fresh;
    });
  }, []);

  const ensureYearWorkspace = useCallback((year: number, theme = '') => {
    setState((prev) => {
      const key = String(year);
      if (prev.yearWorkspaces[key]) {
        if (!theme) return prev;
        return {
          ...prev,
          yearWorkspaces: {
            ...prev.yearWorkspaces,
            [key]: { ...prev.yearWorkspaces[key], theme },
          },
        };
      }
      return {
        ...prev,
        yearWorkspaces: {
          ...prev.yearWorkspaces,
          [key]: createYearWorkspace(year, { theme }),
        },
      };
    });
  }, []);

  const toggleArchiveYear = useCallback((year: number) => {
    setState((prev) => {
      const key = String(year);
      const curr = prev.yearWorkspaces[key] || createYearWorkspace(year);
      return {
        ...prev,
        yearWorkspaces: {
          ...prev.yearWorkspaces,
          [key]: { ...curr, archived: !curr.archived },
        },
      };
    });
  }, []);

  const t = getTranslations(state.settings.language);

  return (
    <LifeOSContext.Provider
      value={{
        state,
        t,
        activeSection,
        setActiveSection,
        period,
        setPeriod,
        periodRange,
        activeYear,
        availableYears,
        selectedDate,
        setSelectedDate,
        updateState,
        updateSettings,
        replaceAllState,
        resetAllData,
        ensureYearWorkspace,
        toggleArchiveYear,
        toast,
        showToast,
        settingsOpen,
        setSettingsOpen,
      }}
    >
      {children}
    </LifeOSContext.Provider>
  );
}

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used inside LifeOSProvider');
  return ctx;
}
