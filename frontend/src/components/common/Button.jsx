import React from 'react';

const VARIANTS = {
  primary:
    'bg-coral text-teal font-semibold hover:bg-coral-dark shadow-soft',
  secondary:
    'bg-teal text-canvas hover:bg-teal-light dark:bg-sage dark:text-teal-deep dark:hover:bg-sage-light shadow-soft',
  outline:
    'border border-sage text-teal hover:bg-sage-soft dark:border-sage/50 dark:text-canvas dark:hover:bg-teal-light',
  ghost:
    'text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light',
  danger:
    'bg-teal text-canvas hover:bg-teal-dark dark:bg-coral-dark dark:text-teal-deep',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2.5',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconRight: IconRight,
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/70 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99] ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
      {IconRight && <IconRight className="w-4 h-4 shrink-0" />}
    </button>
  );
}
