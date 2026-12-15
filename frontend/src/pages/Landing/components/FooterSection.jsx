import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Logo } from '../../../components/layout/Logo';
import { useToast } from '../../../context/ToastContext';
import { useAppData } from '../../../context/AppDataContext';
import { useAuthModal } from '../../../context/AuthModalContext';

export function FooterSection() {
  const { addToast } = useToast();
  const { isAuthenticated } = useAppData();
  const { openAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const handleAnalyzeLink = (e) => {
    if (!isAuthenticated) {
      e.preventDefault();
      openAuthModal('login');
    } else {
      navigate('/analyze');
    }
  };

  const handleInfoNotice = (label, description) => {
    addToast({ title: label, description });
  };

  return (
    <footer className="bg-teal text-canvas border-t border-teal-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-sage/20">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Logo to="/" light />
            <p className="font-serif text-xl text-peach">
              Your Documents. Understood in Minutes.
            </p>
            <p className="text-sm text-sage-light/85 max-w-sm leading-relaxed">
              Stop Reading Everything. Start Understanding What Matters. Built for students,
              educators, researchers, and modern teams.
            </p>
          </div>

          {/* Product Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-peach">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-sage-light">
              <li>
                <Link to="/how-it-works" className="hover:text-coral transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  to="/analyze"
                  onClick={handleAnalyzeLink}
                  className="hover:text-coral transition-colors"
                >
                  Analyze
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-coral transition-colors">
                  Supported Formats
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-coral transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Links */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-peach">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-sage-light">
              <li>
                <Link to="/about" className="hover:text-coral transition-colors">
                  About
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    handleInfoNotice(
                      'Contact DocPoint',
                      'Reach our team at support@docpoint.ai for product inquiries.'
                    )
                  }
                  className="hover:text-coral transition-colors"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Links */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-peach">
              Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-sage-light">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    handleInfoNotice(
                      'Privacy Policy',
                      'DocPoint processes uploaded files solely within your authenticated session.'
                    )
                  }
                  className="hover:text-coral transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    handleInfoNotice(
                      'Terms & Conditions',
                      'DocPoint usage is governed by our standard platform terms of service.'
                    )
                  }
                  className="hover:text-coral transition-colors"
                >
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Back-to-top */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sage-light/80">
          <p>© {new Date().getFullYear()} DocPoint. All rights reserved.</p>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-light/80 hover:bg-coral hover:text-teal text-canvas font-semibold transition-colors"
          >
            Back to top
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
