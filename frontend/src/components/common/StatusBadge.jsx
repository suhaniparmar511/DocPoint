import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';

const STATUS_STYLES = {
  completed: {
    label: 'Completed',
    classes:
      'bg-sage/25 text-teal border-sage dark:bg-sage/20 dark:text-sage-light dark:border-sage/40',
    icon: CheckCircle2,
  },
  analyzed: {
    label: 'Analyzed',
    classes:
      'bg-sage/25 text-teal border-sage dark:bg-sage/20 dark:text-sage-light dark:border-sage/40',
    icon: CheckCircle2,
  },
  processing: {
    label: 'Processing',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  queued: {
    label: 'Queued',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  extracting: {
    label: 'Extracting',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  analyzing: {
    label: 'Analyzing',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  generating_insights: {
    label: 'Generating Insights',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  saving: {
    label: 'Saving',
    classes:
      'bg-peach/45 text-teal border-coral/60 dark:bg-coral/20 dark:text-peach dark:border-coral/40',
    icon: Loader2,
    spin: true,
  },
  failed: {
    label: 'Failed',
    classes:
      'bg-coral/20 text-coral-dark border-coral/60 dark:bg-coral/25 dark:text-coral dark:border-coral/50',
    icon: AlertCircle,
  },
  uploaded: {
    label: 'Uploaded',
    classes:
      'bg-sage-soft text-teal/80 border-sage/60 dark:bg-teal-light dark:text-sage-light dark:border-teal-light',
    icon: Clock,
  },
  pending: {
    label: 'Pending',
    classes:
      'bg-sage-soft text-teal/80 border-sage/60 dark:bg-teal-light dark:text-sage-light dark:border-teal-light',
    icon: Clock,
  },
};

export function StatusBadge({ status = 'completed' }) {
  const key = String(status || 'pending').toLowerCase();
  const config = STATUS_STYLES[key] || STATUS_STYLES.pending;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.classes}`}
    >
      <Icon className={`w-3 h-3 ${config.spin ? 'animate-spin' : ''}`} />
      {config.label}
    </span>
  );
}
