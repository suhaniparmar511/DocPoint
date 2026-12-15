import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Cpu, HelpCircle, Sparkles } from 'lucide-react';
import { Button } from '../../components/common';
import { cardEntrance, staggerContainer } from '../../constants/animations';
import { useAppData } from '../../context/AppDataContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { HeroSection } from './components/HeroSection';

const EXPLORE_CARDS = [
  {
    title: 'How DocPoint Works',
    description: 'See the 4-step workflow and all 6 supported document & spreadsheet formats.',
    to: '/how-it-works',
    icon: Cpu,
    cta: 'View Process',
  },
  {
    title: 'About DocPoint',
    description: 'Discover how DocPoint helps students, educators, researchers, and teams.',
    to: '/about',
    icon: Sparkles,
    cta: 'Explore Platform',
  },
  {
    title: 'Frequently Asked Questions',
    description: 'Answers about supported files, security, account access, and exports.',
    to: '/faq',
    icon: HelpCircle,
    cta: 'Read FAQ',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAppData();
  const { openAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const handleStart = () => {
    if (isAuthenticated) {
      navigate('/analyze');
    } else {
      openAuthModal('register');
    }
  };

  return (
    <div className="overflow-x-hidden">
      <HeroSection />

      {/* Concise Multipage Discovery Band */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
                Explore DocPoint
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas mt-1">
                Built for Clarity Across Every Document
              </h2>
            </div>
            <Button variant="primary" size="md" onClick={handleStart} iconRight={ArrowRight}>
              {isAuthenticated ? 'Go to Analyze' : 'Get Started Free'}
            </Button>
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            className="grid md:grid-cols-3 gap-6"
          >
            {EXPLORE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.to}
                  variants={cardEntrance}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 p-6 shadow-soft hover:shadow-card hover:border-coral/70 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-peach-light dark:bg-teal-deep border border-peach/60 dark:border-teal-light flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-coral" />
                    </div>
                    <h3 className="font-serif text-xl text-teal dark:text-canvas mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-teal/75 dark:text-sage-light leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  <Link
                    to={card.to}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-coral-dark dark:text-coral hover:underline"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="rounded-2xl bg-teal text-canvas p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-teal-light shadow-card"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-coral/20 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-coral" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-canvas">
                  Ready to analyze your first document?
                </h3>
                <p className="text-sm text-sage-light mt-0.5">
                  Sign in or create an account to upload PDF, Word, and Excel files.
                </p>
              </div>
            </div>
            <Button variant="primary" size="md" onClick={handleStart} iconRight={ArrowRight}>
              {isAuthenticated ? 'Open Analyze' : 'Start Analyzing'}
            </Button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
