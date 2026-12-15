import React from 'react';

export function SkeletonLoader({ className = 'h-4 w-full', lines = 1 }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`animate-pulse rounded-lg bg-sage/35 dark:bg-teal-light ${className}`}
        />
      ))}
    </div>
  );
}
