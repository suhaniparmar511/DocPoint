import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../components/common';
import { useAppData } from '../../context/AppDataContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { HowItWorksSection } from '../Landing/components/HowItWorksSection';
import { SupportedFormatsSection } from '../Landing/components/SupportedFormatsSection';

export function HowItWorksPage() {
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
        <HowItWorksSection />
        <SupportedFormatsSection />

        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="font-serif text-3xl text-teal dark:text-canvas">
              See DocPoint in Action With Your Own Files
            </h2>
            <p className="text-base text-teal/75 dark:text-sage-light">
              Create your account and land directly in the Document Analysis workspace.
            </p>
            <div>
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
