import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type AccentTone = 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose' | 'neutral';

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl surface-card shadow-2xl animate-view-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-subtle">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0 cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-2 mt-6">
        <Button variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onCancel();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'violet' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 disabled:opacity-50 disabled:pointer-events-none';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[36px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
  };
  const variants = {
    primary:
      'bg-[var(--brand-violet)] hover:bg-[var(--brand-violet-hover)] text-white shadow-sm',
    violet:
      'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-sm',
    secondary:
      'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-subtle',
    ghost: 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white',
  };
  return <button type={type} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
}

export function Input({
  label,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-[var(--text-secondary)]">{label}</span>}
      <input
        className={`w-full rounded-xl bg-[var(--bg-canvas)] border border-subtle px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-violet)] transition-colors min-h-[40px] ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({
  label,
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-[var(--text-secondary)]">{label}</span>}
      <select
        className={`w-full rounded-xl bg-[var(--bg-canvas)] border border-subtle px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-violet)] transition-colors min-h-[40px] ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Textarea({
  label,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-[var(--text-secondary)]">{label}</span>}
      <textarea
        className={`w-full rounded-xl bg-[var(--bg-canvas)] border border-subtle px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-violet)] transition-colors min-h-[88px] resize-y ${className}`}
        {...props}
      />
    </label>
  );
}

export function ProgressBar({
  value,
  tone = 'accent',
  height = 'h-1.5',
}: {
  value: number;
  tone?: 'accent' | 'violet' | 'cyan' | 'amber' | 'rose' | 'slate';
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const colorMap = {
    accent: 'bg-gradient-to-r from-emerald-500 to-cyan-400',
    violet: 'bg-gradient-to-r from-violet-500 to-cyan-400',
    cyan: 'bg-cyan-400',
    amber: 'bg-gradient-to-r from-amber-500 to-orange-500',
    rose: 'bg-rose-500',
    slate: 'bg-slate-400',
  };
  return (
    <div className={`w-full ${height} rounded-full bg-[var(--bg-elevated)] overflow-hidden`}>
      <div
        className={`${height} ${colorMap[tone]} rounded-full transition-all duration-300 ease-out`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function StatusTag({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: AccentTone;
  className?: string;
}) {
  const map: Record<AccentTone, string> = {
    violet: 'bg-[var(--brand-violet-soft)] text-[var(--brand-violet-text)] border-[var(--brand-violet-border)]',
    emerald: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent-border)]',
    cyan: 'bg-[var(--tone-cyan-soft)] text-[var(--tone-cyan)] border-[var(--tone-cyan-border)]',
    blue: 'bg-[var(--tone-blue-soft)] text-[var(--tone-blue)] border-[var(--tone-blue-border)]',
    amber: 'bg-[var(--tone-amber-soft)] text-[var(--tone-amber)] border-[var(--tone-amber-border)]',
    rose: 'bg-[var(--tone-rose-soft)] text-[var(--tone-rose)] border-[var(--tone-rose-border)]',
    neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-subtle',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 ${map[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function MinimalStatCard({
  value,
  unit,
  label,
  sublabel,
  tone = 'neutral',
  centered = true,
  onClick,
  icon,
}: {
  value: string | number;
  unit?: string;
  label: string;
  sublabel?: string;
  tone?: AccentTone;
  centered?: boolean;
  onClick?: () => void;
  icon?: React.ReactNode;
}) {
  const accentClass =
    tone !== 'neutral' ? `kpi-accent-${tone}` : '';
  const content = (
    <div
      className={`surface-card rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-center ${accentClass} ${
        centered ? 'items-center text-center' : 'items-start text-start'
      } ${onClick ? 'cursor-pointer hover:border-[var(--border-strong)] transition-colors' : ''}`}
    >
      {icon && <div className="mb-2 text-[var(--text-muted)]">{icon}</div>}
      <div className="flex items-baseline gap-1.5 flex-wrap justify-center">
        <span className="text-2xl sm:text-[26px] font-semibold font-data tracking-tight text-[var(--text-primary)] leading-none">
          {value}
        </span>
        {unit && (
          <span className="text-sm font-normal text-[var(--text-secondary)]">{unit}</span>
        )}
      </div>
      <p className="text-xs font-medium text-[var(--text-secondary)] mt-2 truncate max-w-full">
        {label}
      </p>
      {sublabel && (
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate max-w-full">
          {sublabel}
        </p>
      )}
    </div>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full h-full text-start">
        {content}
      </button>
    );
  }
  return content;
}

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="surface-card rounded-2xl px-6 py-12 text-center flex flex-col items-center justify-center">
      {icon && (
        <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-subtle flex items-center justify-center text-[var(--brand-violet-text)] mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mt-1.5 leading-relaxed">{description}</p>
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-subtle max-w-full">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 min-h-[32px] ${
              isActive
                ? 'bg-[var(--brand-violet-soft)] text-[var(--brand-violet-text)] border border-[var(--brand-violet-border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="font-data text-[11px] opacity-80">{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">{title}</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
