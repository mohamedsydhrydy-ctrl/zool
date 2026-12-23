import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: 'en' | 'ar';
  variant?: 'sidebar' | 'header';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'sidebar',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label = lang === 'ar' ? 'تثبيت التطبيق' : 'Install App';
  const iosLabel = lang === 'ar' ? 'تثبيت على iPhone' : 'Install on iOS';

  if (isInstallable) {
    if (variant === 'header') {
      return (
        <button
          type="button"
          onClick={install}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
          aria-label={label}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white shadow-sm transition-colors cursor-pointer min-h-[40px]"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'header' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-violet-500/40 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
            aria-label={iosLabel}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium border border-violet-500/40 bg-violet-500/10 text-[var(--text-primary)] hover:bg-violet-500/20 transition-colors cursor-pointer min-h-[40px]"
          >
            <Download className="w-4 h-4 shrink-0 text-violet-400" />
            <span className="truncate">{iosLabel}</span>
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] border border-strong p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {lang === 'ar' ? 'تثبيت Horizon على iPhone / iPad' : 'Install Horizon on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[var(--text-secondary)] space-y-2.5 list-decimal list-inside">
                <li>
                  {lang === 'ar' ? (
                    <>
                      اضغط على زر <strong className="text-[var(--text-primary)]">المشاركة</strong>{' '}
                      <Share className="inline w-3.5 h-3.5 mx-0.5 align-text-bottom text-violet-400" /> في شريط Safari.
                    </>
                  ) : (
                    <>
                      Tap the <strong className="text-[var(--text-primary)]">Share</strong> button{' '}
                      <Share className="inline w-3.5 h-3.5 mx-0.5 align-text-bottom text-violet-400" /> in the Safari toolbar.
                    </>
                  )}
                </li>
                <li>
                  {lang === 'ar' ? (
                    <>
                      مرّر للأسفل واختر <strong className="text-[var(--text-primary)]">إضافة إلى الشاشة الرئيسية</strong>.
                    </>
                  ) : (
                    <>
                      Scroll down and tap <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
                    </>
                  )}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 text-white py-2.5 text-sm font-medium transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'فهمت' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
