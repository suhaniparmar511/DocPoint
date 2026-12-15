import React from 'react';

export function PageHeader({ title, description, actions, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-sage/45 dark:border-teal-light/60">
      <div>
        {badge && (
          <span className="inline-block mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-coral-dark dark:text-coral">
            {badge}
          </span>
        )}
        <h1 className="font-serif text-2xl sm:text-3xl font-normal text-teal dark:text-canvas">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-teal/75 dark:text-sage-light mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
