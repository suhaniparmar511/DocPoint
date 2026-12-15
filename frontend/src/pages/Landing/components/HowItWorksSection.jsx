import React from 'react';
import { motion } from 'framer-motion';
import { Cpu, Download, Sparkles, UploadCloud } from 'lucide-react';
import { GridBackground } from './GridBackground';

const STEPS = [
  {
    step: '01',
    title: 'Upload',
    description: 'Upload your PDF, Word or Excel document.',
    icon: UploadCloud,
  },
  {
    step: '02',
    title: 'AI Analysis',
    description: 'DocPoint processes the document and understands its content.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Get Insights',
    description: 'Receive summaries, key points and important information.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Understand & Save',
    description: 'Review the results, explore information and download your analysis.',
    icon: Download,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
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
          className="text-center max-w-2xl mx-auto mb-16 space-y-3"
        >
          <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-coral">
            How It Works
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] text-teal dark:text-canvas leading-tight">
            Simple Process. Powerful Results.
          </h2>
          <p className="text-base sm:text-lg text-teal/75 dark:text-sage-light">
            Understand any supported document in just a few simple steps.
          </p>
        </motion.div>

        {/* Connected 4-Step Process */}
        <div className="relative">
          {/* Horizontal connecting line on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-[2px] bg-gradient-to-r from-sage/40 via-coral/60 to-sage/40"
          />

          {/* Vertical connecting line on mobile/tablet */}
          <div
            aria-hidden="true"
            className="lg:hidden absolute top-8 bottom-8 left-7 w-[2px] bg-gradient-to-b from-coral/60 via-sage/50 to-coral/60"
          />

          <div className="grid lg:grid-cols-4 gap-6 lg:gap-6">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.42, delay: idx * 0.08 }}
                  className="relative pl-16 lg:pl-0"
                >
                  {/* Mobile timeline node */}
                  <div className="lg:hidden absolute left-2 top-5 w-10 h-10 rounded-full bg-teal text-canvas border-4 border-canvas dark:border-teal-deep flex items-center justify-center font-brand text-base shadow-soft">
                    {item.step}
                  </div>

                  <div className="h-full rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 p-6 shadow-soft hover:shadow-card hover:border-coral/70 transition-all flex flex-col">
                    {/* Desktop step icon + number */}
                    <div className="hidden lg:flex items-center justify-between mb-6 relative z-10">
                      <div className="w-12 h-12 rounded-2xl bg-teal text-canvas flex items-center justify-center shadow-soft ring-4 ring-canvas dark:ring-teal-deep">
                        <Icon className="w-5 h-5 text-peach" />
                      </div>
                      <span className="font-brand text-3xl text-coral/85 tracking-wider">
                        {item.step}
                      </span>
                    </div>

                    <div className="flex lg:hidden items-center gap-2 mb-2">
                      <Icon className="w-4 h-4 text-coral" />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-coral">
                        Step {item.step}
                      </span>
                    </div>

                    <h3 className="font-serif text-xl text-teal dark:text-canvas mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-teal/75 dark:text-sage-light leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
