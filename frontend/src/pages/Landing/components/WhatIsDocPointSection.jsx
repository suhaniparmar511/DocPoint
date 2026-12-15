import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  FileSpreadsheet,
  HelpCircle,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { ILLUSTRATIONS } from '../../../constants/theme';
import { GridBackground } from './GridBackground';

const CAPABILITIES = [
  {
    icon: Sparkles,
    title: 'Intelligent Summarization',
    description: 'Convert lengthy documents into concise summaries.',
    accent: 'coral',
  },
  {
    icon: ListChecks,
    title: 'Key Point Extraction',
    description: 'Discover important information without reading every page.',
    accent: 'teal',
  },
  {
    icon: HelpCircle,
    title: 'Document Understanding',
    description: 'Ask questions and understand complex information.',
    accent: 'sage',
  },
  {
    icon: FileSpreadsheet,
    title: 'Smart Data Insights',
    description: 'Extract useful information from spreadsheets.',
    accent: 'peach',
  },
  {
    icon: Clock,
    title: 'Time-Saving Productivity',
    description: 'Spend less time searching and more time working.',
    accent: 'coral',
  },
];

const PREVIEW_TABS = [
  {
    id: 'summary',
    label: 'Quick Summary',
    content:
      'Annual financial & operational review highlights 28% emissions reduction, $18.4M clean-tech CapEx, and 91% closed-loop water efficiency.',
    badges: ['Executive Ready', '2 min read'],
  },
  {
    id: 'keypoints',
    label: 'Key Points',
    content:
      '• 74% renewable electricity across European and North American hubs.\n• Tier-2 supplier ESG audits mandatory starting Q1 FY27.',
    badges: ['5 Key Takeaways', 'Page Citations'],
  },
  {
    id: 'spreadsheet',
    label: 'Spreadsheet Insights',
    content:
      'Revenue_Model_FY26.xlsx: Top-performing region grew 19.4% YoY; operating margin improved by 310 bps across 4 quarters.',
    badges: ['Auto KPIs', 'Multi-Sheet'],
  },
];

export function WhatIsDocPointSection() {
  const [activePreview, setActivePreview] = useState('summary');
  const currentTab = PREVIEW_TABS.find((t) => t.id === activePreview) || PREVIEW_TABS[0];

  return (
    <section
      id="about"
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
          className="text-center max-w-3xl mx-auto mb-14 space-y-3"
        >
          <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-coral">
            What is DocPoint?
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] text-teal dark:text-canvas leading-tight">
            More Than a Document Reader.
          </h2>
          <p className="text-base sm:text-lg text-teal/75 dark:text-sage-light leading-relaxed">
            DocPoint is an AI-powered document intelligence platform that helps you read smarter,
            understand faster and focus on what matters.
          </p>
        </motion.div>

        {/* Central Product Dashboard Preview + Illustration */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 shadow-card p-6 sm:p-8 lg:p-10 mb-12"
        >
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            {/* Illustration Side */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-peach-light/65 dark:bg-teal-deep/70 border border-peach/60 dark:border-teal-light/50 p-6">
              <img
                src={ILLUSTRATIONS.webResearch}
                alt="AI-powered document intelligence illustration"
                className="w-full max-w-[280px] h-52 object-contain"
              />
              <p className="mt-3 text-xs font-medium text-teal/70 dark:text-sage-light text-center">
                Built for students, researchers, educators, and business teams
              </p>
            </div>

            {/* Interactive Intelligence Preview */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-brand text-2xl tracking-wide text-teal dark:text-canvas">
                    Doc<span className="text-coral">Point</span> Intelligence Engine
                  </span>
                  <p className="text-xs text-teal/65 dark:text-sage-light/80 mt-0.5">
                    Preview how DocPoint structures dense files into clear outputs
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 bg-sage-soft dark:bg-teal-deep p-1 rounded-xl border border-sage/40 dark:border-teal-light/40">
                  {PREVIEW_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePreview(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        activePreview === tab.id
                          ? 'bg-teal text-canvas shadow-soft'
                          : 'text-teal/75 dark:text-sage-light hover:text-teal dark:hover:text-canvas'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-canvas dark:bg-teal-deep border border-sage/45 dark:border-teal-light/50 p-5 space-y-3 min-h-[130px]">
                <div className="flex flex-wrap items-center gap-2">
                  {currentTab.badges.map((badge) => (
                    <span
                      key={badge}
                      className="px-2.5 py-0.5 rounded-full bg-peach-light dark:bg-teal border border-peach/70 dark:border-teal-light text-[11px] font-semibold text-teal dark:text-peach"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-teal/85 dark:text-sage-light leading-relaxed whitespace-pre-line">
                  {currentTab.content}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 5 Core Capabilities */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.38, delay: idx * 0.06 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl bg-canvas-card/95 dark:bg-teal/65 border border-sage/50 dark:border-teal-light/55 p-5 shadow-soft hover:shadow-card hover:border-coral/70 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-peach-light dark:bg-teal-deep border border-peach/60 dark:border-teal-light flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-coral" />
                  </div>
                  <h3 className="font-serif text-lg text-teal dark:text-canvas leading-snug mb-2">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-teal/75 dark:text-sage-light leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
