import React, { useEffect, useRef, useState } from 'react';

export function Dropdown({ trigger, items = [], align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      <div onClick={() => setOpen((o) => !o)} className="cursor-pointer">
        {trigger}
      </div>
      {open && (
        <div
          className={`absolute z-40 mt-2 w-56 rounded-xl bg-canvas-card dark:bg-teal border border-sage/60 dark:border-teal-light shadow-elevated py-1.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item, idx) =>
            item.divider ? (
              <div key={idx} className="my-1 border-t border-sage/35 dark:border-teal-light/60" />
            ) : (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-sm transition-colors ${
                  item.danger
                    ? 'text-coral-dark font-medium hover:bg-peach-light dark:text-coral dark:hover:bg-teal-light'
                    : 'text-teal dark:text-canvas hover:bg-sage-soft dark:hover:bg-teal-light'
                }`}
              >
                {item.icon && <item.icon className="w-4 h-4 text-coral shrink-0" />}
                <span className="truncate">{item.label}</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
