import React from 'react';
import { Link } from 'react-router-dom';

export function Logo({ to = '/', light = false, collapsed = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      {/* Simple document-inspired brand icon in Deep Teal & Coral */}
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-soft ${
          light ? 'bg-teal-light border border-sage/30' : 'bg-teal dark:bg-teal-light'
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
        >
          <path
            d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"
            stroke="#FFC2B4"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14 3v5h5" stroke="#9DBEB8" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="14" r="2.6" fill="#FF8882" />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-brand text-2xl tracking-wide leading-none ${
              light ? 'text-canvas' : 'text-teal dark:text-canvas'
            }`}
          >
            Doc<span className="text-coral">Point</span>
          </span>
          <span
            className={`text-[9px] uppercase tracking-[0.2em] font-semibold mt-0.5 ${
              light ? 'text-sage-light/85' : 'text-teal/65 dark:text-sage-light/80'
            }`}
          >
            Document AI
          </span>
        </div>
      )}
    </Link>
  );
}
