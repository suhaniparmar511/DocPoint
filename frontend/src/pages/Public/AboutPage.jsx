import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ArrowRight, Briefcase, GraduationCap, Microscope, Users } from 'lucide-react';
import { Button } from '../../components/common';
import { useAppData } from '../../context/AppDataContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { WhatIsDocPointSection } from '../Landing/components/WhatIsDocPointSection';

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: 'Students & Teachers',
    description: 'Turn dense textbooks, lecture notes, and research readings into clear study briefs.',
  },
  {
    icon: Microscope,
    title: 'Researchers',
    description: 'Extract findings, definitions, and key arguments across multi-page PDFs.',
  },
  {
    icon: Briefcase,
    title: 'Business Professionals',
    description: 'Review contracts, proposals, and Excel reports in minutes instead of hours.',
  },
  {
    icon: Users,
    title: 'Entrepreneurs & Teams',
    description: 'Align teams faster with shareable summaries and structured spreadsheet insights.',
  },
];

export function AboutPage() {
  const { isAuthenticated } = useAppData();
  const { openAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const handleCta = () => {
    if (isAuthenticated) {
      navigate('/analyze');
    } else {
      openAuthModal('register');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-hidden">
        <WhatIsDocPointSection />

        <section className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
                Who Uses DocPoint
              </span>
              <h2 className="font-serif text-3xl text-teal dark:text-canvas">
                Designed for Everyone Who Reads to Decide
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {AUDIENCES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 p-6 shadow-soft"
                  >
                    <div className="w-10 h-10 rounded-xl bg-peach-light dark:bg-teal-deep border border-peach/60 dark:border-teal-light flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-coral" />
                    </div>
                    <h3 className="font-serif text-lg text-teal dark:text-canvas mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-teal/75 dark:text-sage-light leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="text-center pt-4">
              <Button variant="primary" size="lg" onClick={handleCta} iconRight={ArrowRight}>
                {isAuthenticated ? 'Go to Analyze' : 'Get Started'}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
