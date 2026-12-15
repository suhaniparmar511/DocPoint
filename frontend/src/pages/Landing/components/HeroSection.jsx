import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/common';
import { ILLUSTRATIONS } from '../../../constants/theme';
import { EASE_OUT_EXPO, fadeUp } from '../../../constants/animations';
import { useAuthModal } from '../../../context/AuthModalContext';
import { useAppData } from '../../../context/AppDataContext';
import { GridBackground } from './GridBackground';

const PROBLEM_POINTS = [
  {
    icon: Clock,
    text: 'Hours wasted reading lengthy documents.',
  },
  {
    icon: Layers,
    text: 'Important information buried in pages of content.',
  },
  {
    icon: AlertCircle,
    text: 'Difficulties understanding complex data.',
  },
];

const SOLUTION_POINTS = [
  'Instant document summaries.',
  'Important information extracted automatically.',
  'Simple explanations of complex content.',
];

const SAMPLE_METADATA_PILLS = [
  'Document Summary',
  'Important Key Points',
  'Topic Extraction',
];

export function HeroSection() {
  const { openAuthModal } = useAuthModal();
  const { isAuthenticated } = useAppData();
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/analyze');
      return;
    }
    openAuthModal('register');
  };

  return (
    <section
      id="home"
      className="relative pt-10 pb-16 sm:pt-14 sm:pb-24 border-b border-sage/35 dark:border-teal-light/35 overflow-hidden"
    >
      <GridBackground variant="hero" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Top Editorial Brand Message */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0}
          className="text-center max-w-4xl mx-auto mb-10 sm:mb-14 space-y-4"
        >
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-peach-light dark:bg-teal border border-peach dark:border-teal-light shadow-soft">
            <span className="text-xs font-semibold uppercase tracking-widest text-teal dark:text-peach">
              AI Document Intelligence Platform
            </span>
          </div>

          <h1
            className="font-serif text-teal dark:text-canvas leading-[1.14] tracking-tight"
            style={{ fontSize: 'clamp(1.75rem, 3.6vw, 3.25rem)' }}
          >
            <span className="block">Stop Reading Everything.</span>
            <span className="block font-accent text-coral font-normal mt-1">
              Start Understanding What Matters.
            </span>
          </h1>
        </motion.div>

        {/* Split Problem vs Solution Comparison */}
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch relative">
          {/* VS Divider Badge on Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-canvas-card dark:bg-teal-deep border border-sage/70 dark:border-teal-light shadow-card items-center justify-center"
          >
            <span className="font-brand text-base tracking-wider text-teal dark:text-peach">
              VS
            </span>
          </div>

          {/* LEFT SIDE: THE PROBLEM */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
            whileHover={{ y: -3 }}
            className="lg:col-span-6 min-w-0 rounded-2xl bg-canvas-card/90 dark:bg-teal/55 backdrop-blur-sm border border-sage/55 dark:border-teal-light/60 shadow-card p-6 sm:p-8 flex flex-col justify-between transition-shadow hover:shadow-elevated"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-peach-light dark:bg-teal-deep text-[11px] font-bold uppercase tracking-widest text-teal dark:text-peach border border-peach/80 dark:border-teal-light">
                  The Problem
                </span>
                <span className="text-xs font-medium text-teal/55 dark:text-sage-light/70">
                  Manual Review
                </span>
              </div>

              <div>
                <h2 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas leading-snug">
                  Too Many Documents. Too Little Time.
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-teal/75 dark:text-sage-light leading-relaxed">
                  Long reports, lengthy PDFs and complex spreadsheets consume valuable time. Finding
                  important information often means reading hundreds of pages.
                </p>
              </div>

              <ul className="space-y-3 pt-1">
                {PROBLEM_POINTS.map((point) => {
                  const Icon = point.icon;
                  return (
                    <li
                      key={point.text}
                      className="flex items-start gap-3 p-3 rounded-xl bg-sage-soft/60 dark:bg-teal-deep/60 border border-sage/40 dark:border-teal-light/40"
                    >
                      <div className="w-7 h-7 rounded-lg bg-peach/70 dark:bg-teal-light flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-teal dark:text-peach" />
                      </div>
                      <span className="text-sm font-medium text-teal/90 dark:text-sage-light">
                        {point.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* unDraw Illustration */}
            <div className="mt-6 rounded-xl bg-peach-light/65 dark:bg-teal-deep/70 border border-peach/50 dark:border-teal-light/50 p-4 flex items-center justify-center">
              <img
                src={ILLUSTRATIONS.documents}
                alt="Overwhelming stack of lengthy documents"
                className="w-full max-w-[260px] h-40 object-contain"
              />
            </div>
          </motion.div>

          {/* RIGHT SIDE: THE SOLUTION */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE_OUT_EXPO }}
            whileHover={{ y: -3 }}
            className="lg:col-span-6 min-w-0 rounded-2xl bg-teal text-canvas border border-teal-light shadow-elevated p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden"
          >
            {/* Subtle corner ambient float */}
            <motion.div
              aria-hidden="true"
              animate={{ scale: [1, 1.06, 1], opacity: [0.16, 0.24, 0.16] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-coral/20 blur-2xl"
            />

            <div className="space-y-5 relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-coral text-teal text-[11px] font-bold uppercase tracking-widest">
                  The Solution
                </span>
                <span className="font-accent text-peach text-sm">
                  Your documents. Simplified.
                </span>
              </div>

              <div>
                <h2 className="font-serif text-2xl sm:text-3xl text-canvas leading-snug">
                  Meet{' '}
                  <span className="font-brand text-3xl sm:text-4xl tracking-wide text-coral">
                    DocPoint
                  </span>
                  .
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-sage-light leading-relaxed">
                  Your intelligent AI document assistant that transforms lengthy files into clear
                  summaries, essential key points and useful insights.
                </p>
              </div>

              <ul className="space-y-2.5">
                {SOLUTION_POINTS.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-canvas">
                    <CheckCircle2 className="w-4 h-4 text-coral shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Illustrative Product UI Preview */}
              <div className="rounded-xl bg-teal-deep/90 border border-sage/30 p-4 space-y-3 shadow-card">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-sage/20">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-coral/20 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-coral" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-canvas truncate">
                        Sample_Research_Report.pdf
                      </p>
                      <p className="text-[10px] text-sage-light/80">
                        Sample document • AI-powered analysis
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-sage/20 text-peach text-[10px] font-semibold shrink-0 border border-sage/25">
                    Illustrative Preview
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-peach">
                    <Sparkles className="w-3 h-3 text-coral" />
                    AI SUMMARY &amp; KEY INSIGHTS
                  </div>
                  <p className="text-xs text-sage-light/95 leading-relaxed">
                    DocPoint transforms lengthy documents into clear summaries, highlights important
                    information, and helps you understand key concepts faster.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SAMPLE_METADATA_PILLS.map((label) => (
                      <span
                        key={label}
                        className="px-2.5 py-0.5 rounded-md bg-teal-light/80 text-[11px] text-canvas border border-sage/25"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Strong CTA */}
            <div className="mt-6 pt-4 border-t border-sage/25 flex flex-wrap items-center justify-between gap-4 relative z-10">
              <Button
                variant="primary"
                size="lg"
                onClick={handleGetStarted}
                iconRight={ArrowRight}
                className="transition-transform duration-200 hover:scale-[1.02]"
              >
                Get Started
              </Button>
              <span className="text-xs font-medium text-peach/90">
                Your documents. Simplified.
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
