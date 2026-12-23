import React, { useRef, useState } from 'react';
import { Download, Upload, Calendar, FileSpreadsheet, Trash2, Moon, Sun, Globe } from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import {
  exportBackupJSON,
  exportCalendarICS,
  exportGoalsCSV,
  exportTransactionsCSV,
  validateBackupJSON,
} from '../store/storage';
import { Button, ConfirmDialog, Input, Modal, Select } from './ui';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'EGP', 'SDG', 'KWD', 'QAR', 'CAD'];

export function SettingsModal() {
  const {
    state,
    t,
    settingsOpen,
    setSettingsOpen,
    updateSettings,
    replaceAllState,
    resetAllData,
    showToast,
  } = useLifeOS();
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof validateBackupJSON>>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const validated = validateBackupJSON(text);
      if (!validated) {
        showToast(t.importError, 'error');
      } else {
        setPendingImport(validated);
      }
    };
    reader.onerror = () => {
      showToast(t.importError, 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={t.settings}
        subtitle={t.savedLocally}
        maxWidth="max-w-xl"
      >
        <div className="space-y-6">
          {/* Profile & Preferences */}
          <div className="space-y-4">
            <Input
              label={t.yourName}
              placeholder={t.yourNamePlaceholder}
              value={state.settings.userName}
              onChange={(e) => updateSettings({ userName: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  {t.language}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-subtle">
                  <button
                    type="button"
                    onClick={() => updateSettings({ language: 'en' })}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      state.settings.language === 'en'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-subtle'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ language: 'ar' })}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      state.settings.language === 'ar'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-subtle'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    العربية
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  {state.settings.language === 'ar' ? 'المظهر' : 'Theme'}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--bg-elevated)] border border-subtle">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      state.settings.theme === 'dark'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-subtle'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    {t.darkMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      state.settings.theme === 'light'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-subtle'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    {t.lightMode}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label={t.currency}
                value={state.settings.currency}
                onChange={(e) => updateSettings({ currency: e.target.value })}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>

              <Select
                label={t.weekStartsOn}
                value={String(state.settings.weekStartsOn)}
                onChange={(e) =>
                  updateSettings({ weekStartsOn: Number(e.target.value) as 0 | 1 | 6 })
                }
              >
                <option value="0">{t.sunday}</option>
                <option value="1">{t.monday}</option>
                <option value="6">{t.saturday}</option>
              </Select>
            </div>
          </div>

          {/* Backup & Export */}
          <div className="pt-5 border-t border-subtle space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.backupAndExport}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  exportBackupJSON(state);
                  showToast(t.exportStarted);
                }}
                className="justify-start"
              >
                <Download className="w-4 h-4" />
                {t.exportJson}
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                className="justify-start"
              >
                <Upload className="w-4 h-4" />
                {t.importJson}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImport}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  exportTransactionsCSV(state);
                  showToast(t.exportStarted);
                }}
                className="justify-start"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.exportFinCsv}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  exportGoalsCSV(state);
                  showToast(t.exportStarted);
                }}
                className="justify-start"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.exportGoalsCsv}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  exportCalendarICS(state);
                  showToast(t.exportStarted);
                }}
                className="justify-start sm:col-span-2"
              >
                <Calendar className="w-4 h-4" />
                {t.exportIcs}
              </Button>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="pt-5 border-t border-subtle flex items-center justify-between gap-4">
            <span className="text-xs text-[var(--text-muted)]">
              {state.goals.length} {t.goalsCount} · {state.tasks.length} {t.tasksCount} · {state.transactions.length} {t.transactionsCount}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)} className="text-rose-500 hover:text-rose-400">
              <Trash2 className="w-3.5 h-3.5" />
              {t.resetAllData}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title={t.importConfirmTitle}
        description={t.importConfirmDesc}
        confirmLabel={t.confirmImport}
        cancelLabel={t.cancel}
        destructive={false}
        onConfirm={() => {
          if (pendingImport) {
            replaceAllState(pendingImport);
            showToast(t.importSuccess, 'success');
          }
        }}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmReset}
        title={t.resetConfirmTitle}
        description={t.resetConfirmDesc}
        confirmLabel={t.confirmReset}
        cancelLabel={t.cancel}
        onConfirm={() => {
          resetAllData();
          setSettingsOpen(false);
          showToast(t.saved, 'success');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}
