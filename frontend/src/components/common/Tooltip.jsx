import React, { useState } from 'react';

export function Tooltip({ content, children, position = 'top' }) {
  const [visible, setVisible] = useState(false);

  const posClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && content && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-teal text-canvas dark:bg-peach dark:text-teal-deep px-2.5 py-1 text-xs font-medium shadow-card ${
            posClasses[position] || posClasses.top
          }`}
        >
          {content}
        </div>
      )}
    </div>
  );
}
