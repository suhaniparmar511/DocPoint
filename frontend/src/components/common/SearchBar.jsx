import React from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search documents, insights, or topics...',
  className = '',
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-4 h-4 text-sage-dark dark:text-sage absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-10 pr-9 rounded-xl border border-sage/70 dark:border-teal-light bg-canvas-card dark:bg-teal-dark text-sm text-teal dark:text-canvas placeholder:text-sage-dark/75 focus:outline-none focus:ring-2 focus:ring-coral/50 focus:border-coral transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-teal hover:bg-peach-light dark:text-sage-light"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
