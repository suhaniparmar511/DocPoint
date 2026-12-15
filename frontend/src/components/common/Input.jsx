import React from 'react';

export function Input({
  label,
  error,
  icon: Icon,
  rightElement,
  className = '',
  id,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-teal dark:text-sage-light"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="w-4 h-4 text-sage-dark dark:text-sage absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          id={inputId}
          className={`w-full h-11 rounded-xl border bg-canvas-card dark:bg-teal-dark text-sm text-teal dark:text-canvas placeholder:text-sage-dark/70 border-sage/70 dark:border-teal-light focus:outline-none focus:ring-2 focus:ring-coral/50 focus:border-coral transition-colors ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${rightElement ? 'pr-11' : 'pr-3.5'}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
      {error && <p className="text-xs text-coral-dark font-medium dark:text-coral">{error}</p>}
    </div>
  );
}
