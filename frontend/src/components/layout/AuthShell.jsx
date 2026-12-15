import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Logo } from './Logo';

export function AuthShell({
  illustration,
  illustrationAlt,
  sideTitle,
  sideSubtitle,
  children,
}) {
  const location = useLocation();
  const isLogin = location.pathname === '/login';
  const isRegister = location.pathname === '/register';

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-12 bg-canvas dark:bg-teal-deep">
      {/* Form Card Column (prioritized first on mobile) */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12 relative overflow-hidden">
        {/* Soft Peach & Sage decorative accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-peach/45 dark:bg-teal/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-sage/35 dark:bg-teal-light/25 blur-3xl"
        />

        <div className="relative z-10 w-full max-w-md space-y-5">
          {/* Clear Login / Register Switcher with Coral Underline */}
          <div className="flex items-center justify-center gap-8 border-b border-sage/45 dark:border-teal-light/60">
            <Link
              to="/login"
              className={`relative pb-3 text-sm font-semibold transition-colors ${
                isLogin
                  ? 'text-teal dark:text-canvas'
                  : 'text-teal/60 hover:text-teal dark:text-sage-light/70 dark:hover:text-canvas'
              }`}
            >
              Login
              {isLogin && (
                <motion.span
                  layoutId="auth-switcher-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute left-0 right-0 -bottom-[1px] h-[3px] rounded-full bg-coral"
                />
              )}
            </Link>

            <Link
              to="/register"
              className={`relative pb-3 text-sm font-semibold transition-colors ${
                isRegister
                  ? 'text-teal dark:text-canvas'
                  : 'text-teal/60 hover:text-teal dark:text-sage-light/70 dark:hover:text-canvas'
              }`}
            >
              Register
              {isRegister && (
                <motion.span
                  layoutId="auth-switcher-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute left-0 right-0 -bottom-[1px] h-[3px] rounded-full bg-coral"
                />
              )}
            </Link>
          </div>

          {/* Centered Rounded Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full rounded-2xl bg-canvas-card dark:bg-teal border border-sage/60 dark:border-teal-light shadow-elevated p-6 sm:p-8"
          >
            <div className="mb-5">
              <Logo to="/" />
            </div>
            {children}
          </motion.div>
        </div>
      </div>

      {/* Illustration Column */}
      <div className="lg:col-span-5 flex flex-col justify-center items-center p-8 sm:p-12 bg-peach-light/80 dark:bg-teal border-t lg:border-t-0 lg:border-l border-sage/40 dark:border-teal-light/50">
        <div className="max-w-sm text-center space-y-5">
          <div className="p-6 rounded-2xl bg-canvas-card/90 dark:bg-teal-dark border border-peach dark:border-teal-light shadow-card">
            <img
              src={illustration}
              alt={illustrationAlt}
              className="w-64 sm:w-72 h-52 mx-auto object-contain"
            />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas">
            {sideTitle}
          </h2>
          <p className="text-sm text-teal/80 dark:text-sage-light leading-relaxed">
            {sideSubtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
