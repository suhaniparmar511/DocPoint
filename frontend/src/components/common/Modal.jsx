import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, subtitle, children, footer, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-teal-deep/55 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} rounded-2xl bg-canvas-card dark:bg-teal border border-sage/70 dark:border-teal-light shadow-elevated overflow-hidden`}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-sage/40 dark:border-teal-light/60">
            <div>
              {title && (
                <h3 className="font-serif text-lg font-semibold text-teal dark:text-canvas">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-teal/75 dark:text-sage-light mt-0.5">{subtitle}</p>
              )}
            </div>
            {onClose && (
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        <div className="p-6">{children}</div>
        {footer && (
          <div className="px-6 py-4 bg-sage-soft/60 dark:bg-teal-dark/60 border-t border-sage/40 dark:border-teal-light/60 flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
