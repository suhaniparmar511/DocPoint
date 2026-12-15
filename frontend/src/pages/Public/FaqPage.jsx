import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../components/common';
import { useAppData } from '../../context/AppDataContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { FaqSection } from '../Landing/components/FaqSection';

export function FaqPage() {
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
        <FaqSection />

        <section className="pb-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/70 border border-sage/55 dark:border-teal-light/60 p-8 shadow-soft space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas">
                Ready to simplify your documents?
              </h2>
              <p className="text-sm sm:text-base text-teal/75 dark:text-sage-light">
                Sign in or create an account to upload PDF, Word, and Excel files in DocPoint.
              </p>
              <Button variant="primary" size="lg" onClick={handleCta} iconRight={ArrowRight}>
                {isAuthenticated ? 'Open Analyze Workspace' : 'Get Started'}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
