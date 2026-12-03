import React, { useEffect } from 'react';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  headerRight?: React.ReactNode;
  headerLeftMedia?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  headerRight,
  headerLeftMedia,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-dark-surface-dim/80 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`bg-dark-surface-container text-dark-on-surface border border-gold rounded-lg shadow-2xl p-0 ${maxWidthClass} w-full max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <header className="flex items-start justify-between gap-gutter-md p-gutter-lg border-b border-dark-outline-variant bg-royal-blue shrink-0">
          <div className="flex items-center gap-gutter-md">
            {headerLeftMedia}
            <div>
              <h2 id={titleId} className="font-headline text-headline-md text-gold-bright">
                {title}
              </h2>
              {subtitle ? (
                <p className="font-body text-body-md text-dark-on-primary-container">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-gutter-md shrink-0">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="p-gutter-xs rounded text-dark-on-primary-container hover:text-gold-bright transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        <div className="overflow-y-auto flex-1">{children}</div>

        {footer ? (
          <footer className="flex items-center justify-end gap-gutter-sm p-gutter-lg pt-0 shrink-0">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
};
