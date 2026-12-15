import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 'md', label, className = '' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-9 h-9',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 text-teal dark:text-sage-light ${className}`}>
      <Loader2 className={`animate-spin text-coral ${sizes[size] || sizes.md}`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
