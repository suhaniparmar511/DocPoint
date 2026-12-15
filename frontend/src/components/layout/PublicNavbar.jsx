import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  History,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { Button } from '../common';
import { useTheme } from '../../context/ThemeContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';

const PUBLIC_NAV = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Analyze', to: '/analyze', requiresAuth: true },
  { label: 'About', to: '/about' },
  { label: 'FAQ', to: '/faq' },
];

export function PublicNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const { theme, toggleTheme } = useTheme();
  const { openAuthModal } = useAuthModal();
  const { user, isAuthenticated, logoutUser } = useAppData();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close profile dropdown on click outside or Escape
  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleAnalyzeClick = (e) => {
    setMobileOpen(false);
    if (!isAuthenticated) {
      e.preventDefault();
      openAuthModal('login');
    }
  };

  const handleGetStarted = () => {
    setMobileOpen(false);
    openAuthModal('register');
  };

  const handleLogout = () => {
    setProfileOpen(false);
    setMobileOpen(false);
    logoutUser();
    addToast({
      title: 'Signed out',
      description: 'You have been signed out of DocPoint.',
    });
    navigate('/', { replace: true });
  };

  const userInitials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-canvas/95 dark:bg-teal-deep/95 backdrop-blur-md border-b border-sage/45 dark:border-teal-light/50 shadow-soft'
          : 'bg-canvas/85 dark:bg-teal-deep/85 backdrop-blur-sm border-b border-sage/25 dark:border-teal-light/25'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: DocPoint Logo */}
        <div className="shrink-0">
          <Logo to="/" />
        </div>

        {/* Center: Navigation Links */}
        <nav
          className="hidden md:flex items-center gap-6 lg:gap-8"
          aria-label="Primary navigation"
        >
          {PUBLIC_NAV.map((item) => {
            const isActive =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={item.requiresAuth ? handleAnalyzeClick : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-teal dark:text-canvas font-semibold'
                    : 'text-teal/75 hover:text-teal dark:text-sage-light/85 dark:hover:text-canvas'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="public-navbar-underline"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full bg-coral"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Theme Toggle + Get Started (Guest) OR User Profile Dropdown (Auth) */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-xl text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!isAuthenticated ? (
            <Button
              variant="primary"
              size="sm"
              onClick={handleGetStarted}
              iconRight={ArrowRight}
            >
              Get Started
            </Button>
          ) : (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border border-sage/60 dark:border-teal-light bg-canvas-card dark:bg-teal hover:border-coral transition-colors shadow-soft"
              >
                <div className="w-7 h-7 rounded-lg bg-coral text-teal flex items-center justify-center text-sm font-brand shrink-0">
                  {userInitials}
                </div>
                <span className="text-xs font-semibold text-teal dark:text-canvas max-w-[130px] truncate">
                  {user.name}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-teal/70 dark:text-sage-light transition-transform duration-200 ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    role="menu"
                    className="absolute right-0 mt-2 w-64 rounded-2xl bg-canvas-card dark:bg-teal border border-sage/55 dark:border-teal-light shadow-elevated overflow-hidden z-50"
                  >
                    {/* User Identity Header */}
                    <div className="px-4 py-3.5 bg-canvas dark:bg-teal-deep/70 border-b border-sage/40 dark:border-teal-light/50">
                      <p className="text-sm font-semibold text-teal dark:text-canvas truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-teal/65 dark:text-sage-light truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    {/* Menu Actions */}
                    <div className="p-2 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/history');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-teal dark:text-canvas hover:bg-peach-light/70 dark:hover:bg-teal-light transition-colors text-left"
                      >
                        <History className="w-4 h-4 text-coral shrink-0" />
                        <span>Analysis History</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-teal dark:text-canvas hover:bg-peach-light/70 dark:hover:bg-teal-light transition-colors text-left"
                      >
                        <Settings className="w-4 h-4 text-coral shrink-0" />
                        <span>Account Settings</span>
                      </button>

                      <div className="my-1 border-t border-sage/35 dark:border-teal-light/40" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-coral-dark dark:text-coral hover:bg-peach-light/60 dark:hover:bg-teal-deep/70 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-sage/50 dark:border-teal-light text-teal dark:text-canvas"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-sage/40 dark:border-teal-light/40 bg-canvas dark:bg-teal-deep"
          >
            <div className="px-4 py-4 space-y-1.5">
              {PUBLIC_NAV.map((item) => {
                const isActive =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={item.requiresAuth ? handleAnalyzeClick : () => setMobileOpen(false)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-peach-light dark:bg-teal text-teal dark:text-canvas font-semibold border-l-4 border-coral'
                        : 'text-teal/80 dark:text-sage-light hover:bg-sage-soft dark:hover:bg-teal/60'
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-3 mt-2 border-t border-sage/35 dark:border-teal-light/40">
                {!isAuthenticated ? (
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full"
                    onClick={handleGetStarted}
                    iconRight={ArrowRight}
                  >
                    Get Started
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-canvas-card dark:bg-teal border border-sage/45 dark:border-teal-light">
                      <div className="w-8 h-8 rounded-lg bg-coral text-teal flex items-center justify-center text-sm font-brand shrink-0">
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-teal dark:text-canvas truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-teal/65 dark:text-sage-light truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={History}
                        onClick={() => {
                          setMobileOpen(false);
                          navigate('/history');
                        }}
                      >
                        History
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Settings}
                        onClick={() => {
                          setMobileOpen(false);
                          navigate('/settings');
                        }}
                      >
                        Settings
                      </Button>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-coral-dark dark:text-coral"
                      icon={LogOut}
                      onClick={handleLogout}
                    >
                      Logout
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
