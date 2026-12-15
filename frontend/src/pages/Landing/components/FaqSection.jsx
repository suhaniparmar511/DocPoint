import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { GridBackground } from './GridBackground';

const FAQS = [
  {
    q: 'What is DocPoint?',
    a: 'DocPoint is an AI Document Intelligence Platform built for students, teachers, researchers, and business professionals. It transforms lengthy PDFs, Word documents, and Excel spreadsheets into concise summaries, key points, main topics, and clear definitions.',
  },
  {
    q: 'Which file formats are supported?',
    a: 'DocPoint supports PDF, DOCX, DOC, XLSX, XLS, and CSV files — covering both rich text documents and structured spreadsheets.',
  },
  {
    q: 'How does AI document summarization work?',
    a: 'Once you upload a file, DocPoint parses its sections, headings, and tables, then generates both a Quick Summary for fast scanning and a Detailed Summary with structured conclusions.',
  },
  {
    q: 'Can I extract important key points?',
    a: 'Yes. DocPoint automatically identifies and extracts the most important key points, main topics, and key definitions with page references so you never miss critical details.',
  },
  {
    q: 'Can I analyze Excel spreadsheets?',
    a: 'Yes. You can upload XLSX, XLS, and CSV files to surface key metrics, summaries, and visual trend previews without manually combing through rows and columns.',
  },
  {
    q: 'Do I need an account to analyze documents?',
    a: 'Yes. Guests can browse the DocPoint landing page and explore sample analysis previews, but an account is required before uploading and analyzing your own documents. Signing in keeps your work organized and accessible.',
  },
  {
    q: 'Is my uploaded document secure?',
    a: 'Yes. Documents are processed in an isolated workspace with strict access controls tied to your authenticated account.',
  },
  {
    q: 'Can I download my analysis?',
    a: 'Yes. You can download your generated summaries, key points, and definitions directly from the Analyze workspace for offline review or sharing.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="relative py-20 sm:py-28 overflow-hidden"
    >
      <GridBackground variant="subtle" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12 space-y-3"
        >
          <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-coral">
            Support &amp; Clarity
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] text-teal dark:text-canvas">
            Frequently Asked Questions
          </h2>
        </motion.div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border transition-colors ${
                  isOpen
                    ? 'bg-canvas-card dark:bg-teal/80 border-coral/70 shadow-soft'
                    : 'bg-canvas-card/85 dark:bg-teal/55 border-sage/50 dark:border-teal-light/50 hover:border-sage'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-serif text-lg sm:text-xl text-teal dark:text-canvas">
                    {item.q}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-coral text-teal'
                        : 'bg-sage-soft dark:bg-teal-deep text-teal dark:text-sage-light'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pt-0 text-sm sm:text-base text-teal/80 dark:text-sage-light leading-relaxed border-t border-sage/25 dark:border-teal-light/30 mt-1 pt-3">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
