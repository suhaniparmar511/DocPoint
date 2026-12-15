import React from 'react';
import { motion } from 'framer-motion';
import {
  FileSpreadsheet,
  FileText,
  FileType,
  Sheet,
  Table2,
} from 'lucide-react';
import { GridBackground } from './GridBackground';

const FORMAT_CARDS = [
  {
    ext: 'PDF',
    category: 'Document Analysis',
    description: 'Research papers, annual reports, contracts, and study guides.',
    icon: FileText,
    badgeColor: 'bg-coral/15 text-coral-dark dark:text-coral border-coral/40',
  },
  {
    ext: 'DOCX',
    category: 'Document Analysis',
    description: 'Modern Microsoft Word documents, proposals, and project briefs.',
    icon: FileType,
    badgeColor: 'bg-teal/10 text-teal dark:text-peach border-teal/25 dark:border-peach/30',
  },
  {
    ext: 'DOC',
    category: 'Document Analysis',
    description: 'Legacy Word files, archived memos, and academic manuscripts.',
    icon: FileText,
    badgeColor: 'bg-sage/25 text-teal dark:text-sage-light border-sage/50',
  },
  {
    ext: 'XLSX',
    category: 'Spreadsheet Analysis',
    description: 'Multi-sheet Excel workbooks, financial models, and KPI tables.',
    icon: FileSpreadsheet,
    badgeColor: 'bg-peach-light dark:bg-teal-deep text-teal dark:text-peach border-peach',
  },
  {
    ext: 'XLS',
    category: 'Spreadsheet Analysis',
    description: 'Classic Excel spreadsheets and operational tracking workbooks.',
    icon: Sheet,
    badgeColor: 'bg-sage/25 text-teal dark:text-sage-light border-sage/50',
  },
  {
    ext: 'CSV',
    category: 'Spreadsheet Analysis',
    description: 'Structured datasets, survey exports, and analytics logs.',
    icon: Table2,
    badgeColor: 'bg-coral/15 text-coral-dark dark:text-coral border-coral/40',
  },
];

export function SupportedFormatsSection() {
  return (
    <section
      id="formats"
      className="relative py-20 sm:py-28 border-b border-sage/35 dark:border-teal-light/35 overflow-hidden"
    >
      <GridBackground variant="subtle" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-14 space-y-3"
        >
          <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-coral">
            Supported Formats
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] text-teal dark:text-canvas leading-tight">
            One Platform. Multiple File Formats.
          </h2>
          <p className="text-base sm:text-lg text-teal/75 dark:text-sage-light">
            Bring your documents together and let DocPoint simplify the information. Built for
            both rich text document analysis and structured spreadsheet analysis.
          </p>
        </motion.div>

        {/* Format Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FORMAT_CARDS.map((format, idx) => {
            const Icon = format.icon;
            return (
              <motion.div
                key={format.ext}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.36, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="group rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 p-6 shadow-soft hover:shadow-card hover:border-coral/75 transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-peach-light dark:bg-teal-deep border border-peach/65 dark:border-teal-light flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5 text-teal dark:text-peach" />
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${format.badgeColor}`}
                  >
                    {format.category}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mb-1.5">
                  <h3 className="font-brand text-3xl tracking-wide text-teal dark:text-canvas">
                    .{format.ext}
                  </h3>
                  <span className="text-xs font-semibold uppercase tracking-wider text-coral">
                    {format.ext}
                  </span>
                </div>

                <p className="text-sm text-teal/75 dark:text-sage-light leading-relaxed">
                  {format.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
