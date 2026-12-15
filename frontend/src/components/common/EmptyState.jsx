import React from 'react';
import { Button } from './Button';

export function EmptyState({
  illustration,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-sage dark:border-teal-light bg-peach-light/60 dark:bg-teal/60 ${className}`}
    >
      {illustration && (
        <div className="p-4 rounded-2xl bg-peach/35 dark:bg-teal-dark/50 mb-5">
          <img
            src={illustration}
            alt={title}
            className="w-48 max-w-full h-36 object-contain"
          />
        </div>
      )}
      <h3 className="font-serif text-xl font-semibold text-teal dark:text-canvas">{title}</h3>
      {description && (
        <p className="text-sm text-teal/75 dark:text-sage-light max-w-md mt-2 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-6">
          <Button onClick={onAction} icon={actionIcon}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
