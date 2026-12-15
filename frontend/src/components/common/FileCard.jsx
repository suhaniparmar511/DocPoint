import React from 'react';
import {
  Eye,
  FileSpreadsheet,
  FileText,
  MoreVertical,
  Star,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Dropdown } from './Dropdown';

function getFormatIcon(format) {
  if (['XLSX', 'XLS', 'CSV'].includes(format)) return FileSpreadsheet;
  return FileText;
}

export function FileCard({
  doc,
  viewMode = 'grid',
  onOpen,
  onToggleFavorite,
  onDelete,
}) {
  const Icon = getFormatIcon(doc.format);

  const menuItems = [
    { label: 'View Summary', icon: Eye, onClick: () => onOpen?.(doc) },
    { label: 'Ask AI Assistant', icon: MessageSquare, onClick: () => onOpen?.(doc) },
    {
      label: doc.favorite ? 'Remove Favorite' : 'Mark Favorite',
      icon: Star,
      onClick: () => onToggleFavorite?.(doc.id),
    },
    { divider: true },
    { label: 'Delete Document', icon: Trash2, danger: true, onClick: () => onDelete?.(doc) },
  ];

  if (viewMode === 'list') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-canvas-card dark:bg-teal border border-sage/60 dark:border-teal-light hover:border-coral transition-all shadow-soft">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-peach/45 dark:bg-teal-dark flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5 text-teal dark:text-coral" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpen?.(doc)}
                className="font-medium text-sm text-teal dark:text-canvas hover:text-coral-dark dark:hover:text-coral truncate text-left"
              >
                {doc.name}
              </button>
              {doc.favorite && <Star className="w-3.5 h-3.5 text-coral fill-coral shrink-0" />}
            </div>
            <p className="text-xs text-teal/70 dark:text-sage-light mt-0.5">
              {doc.format} • {doc.size} • Uploaded {doc.uploadDate}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          <StatusBadge status={doc.status} />
          <button
            type="button"
            onClick={() => onOpen?.(doc)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-coral text-teal hover:bg-coral-dark transition-colors"
          >
            View Summary
          </button>
          <Dropdown
            trigger={
              <button
                type="button"
                aria-label="Document actions"
                className="p-1.5 rounded-lg text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            }
            items={menuItems}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col justify-between p-5 rounded-2xl bg-canvas-card dark:bg-teal border border-sage/65 dark:border-teal-light hover:border-coral hover:shadow-card transition-all duration-200">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="w-11 h-11 rounded-xl bg-peach/45 dark:bg-teal-dark flex items-center justify-center">
            <Icon className="w-5 h-5 text-teal dark:text-coral" />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleFavorite?.(doc.id)}
              aria-label="Toggle favorite"
              className="p-1.5 rounded-lg text-coral hover:bg-peach-light dark:hover:bg-teal-light transition-colors"
            >
              <Star className={`w-4 h-4 ${doc.favorite ? 'fill-coral' : ''}`} />
            </button>
            <Dropdown
              trigger={
                <button
                  type="button"
                  aria-label="More options"
                  className="p-1.5 rounded-lg text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light transition-colors"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              }
              items={menuItems}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen?.(doc)}
          className="mt-4 block text-left font-medium text-sm text-teal dark:text-canvas group-hover:text-coral-dark dark:group-hover:text-coral transition-colors line-clamp-2"
        >
          {doc.name}
        </button>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-teal/75 dark:text-sage-light">
          <span className="px-2 py-0.5 rounded-md bg-sage-soft dark:bg-teal-dark font-semibold text-[11px] text-teal dark:text-sage-light">
            {doc.format}
          </span>
          <span>{doc.size}</span>
          <span>•</span>
          <span>{doc.uploadDate}</span>
        </div>
      </div>

      <div className="mt-5 pt-3.5 border-t border-sage/35 dark:border-teal-light/60 flex items-center justify-between gap-2">
        <StatusBadge status={doc.status} />
        <button
          type="button"
          onClick={() => onOpen?.(doc)}
          className="text-xs font-semibold text-teal dark:text-coral hover:underline"
        >
          View summary →
        </button>
      </div>
    </div>
  );
}
