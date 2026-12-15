import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Logo } from '../layout/Logo';
import { useAuthModal } from '../../context/AuthModalContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { authService, getApiErrorMessage } from '../../services/api';

export function AuthenticationModal() {
  const { isOpen, activeTab, setActiveTab, closeAuthModal, completeAuthSuccess } = useAuthModal();
  const { setAuthSession } = useAppData();
  const { addToast } = useToast();
  const navigate = useNavigate();

  // Independent password visibility states
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [remember, setRemember] = useState(true);

  // Register state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeAuthModal]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const response = await authService.login({
        email: loginEmail,
        password: loginPassword,
        remember_me: remember,
      });
      setAuthSession(response.data);
      completeAuthSuccess();
      addToast({
        title: 'Signed in to DocPoint',
        description: 'Redirected to your Document Analysis workspace.',
        variant: 'success',
      });
      navigate('/analyze', { replace: true });
    } catch (err) {
      setAuthError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (regPassword.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setAuthError('Please accept the Terms & Conditions to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await authService.register({
        full_name: fullName,
        email: regEmail,
        password: regPassword,
        confirm_password: confirmPassword,
      });
      setAuthSession(response.data);
      completeAuthSuccess();
      addToast({
        title: 'Account created',
        description: 'Welcome to DocPoint! You can now upload and analyze documents.',
        variant: 'success',
      });
      navigate('/analyze', { replace: true });
    } catch (err) {
      setAuthError(getApiErrorMessage(err, 'Could not create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeAuthModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-teal-deep/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="DocPoint Authentication"
        >
          <motion.div
            key="auth-modal-card"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-canvas-card dark:bg-teal border border-sage/60 dark:border-teal-light shadow-elevated p-5 sm:p-8"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close authentication modal"
              className="absolute top-4 right-4 p-2 rounded-xl text-teal/70 hover:text-teal hover:bg-peach-light dark:text-sage-light dark:hover:bg-teal-light transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Top Tab Switcher */}
            <div className="flex items-center justify-center gap-10 border-b border-sage/45 dark:border-teal-light/60 mb-6 pt-1">
              {[
                { id: 'login', label: 'LOGIN' },
                { id: 'register', label: 'REGISTER' },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setAuthError('');
                    }}
                    className={`relative pb-3 text-xs font-bold tracking-widest transition-colors ${
                      isActive
                        ? 'text-teal dark:text-canvas'
                        : 'text-teal/55 hover:text-teal dark:text-sage-light/70 dark:hover:text-canvas'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.span
                        layoutId="modal-auth-underline"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute left-0 right-0 -bottom-[1px] h-[3px] rounded-full bg-coral"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mb-4">
              <Logo to="/" />
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-coral/15 border border-coral/45 flex items-start gap-2 text-xs font-medium text-coral-dark dark:text-coral">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {activeTab === 'login' ? (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl text-teal dark:text-canvas">
                    Sign In to DocPoint
                  </h2>
                  <p className="text-xs sm:text-sm text-teal/75 dark:text-sage-light mt-1">
                    Access your Document Analysis workspace, saved files, and AI insights.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <Input
                    label="Email Address"
                    type="email"
                    icon={Mail}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                  />

                  <Input
                    label="Password"
                    type={showLoginPassword ? 'text' : 'password'}
                    icon={Lock}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((s) => !s)}
                        aria-label={showLoginPassword ? 'Hide login password' : 'Show login password'}
                        className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    }
                  />

                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-teal/85 dark:text-sage-light">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="rounded border-sage text-teal focus:ring-coral"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        addToast({
                          title: 'Password Reset',
                          description:
                            'Contact your workspace administrator or update your password in Account Settings.',
                        })
                      }
                      className="font-semibold text-coral-dark dark:text-coral hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={submitting}
                    iconRight={ArrowRight}
                  >
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </Button>
                </form>

                <p className="text-center text-xs sm:text-sm text-teal/75 dark:text-sage-light pt-1">
                  New to DocPoint?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setAuthError('');
                    }}
                    className="font-semibold text-coral-dark dark:text-coral hover:underline"
                  >
                    Create an account
                  </button>
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl text-teal dark:text-canvas">
                    Create Your Account
                  </h2>
                  <p className="text-xs sm:text-sm text-teal/75 dark:text-sage-light mt-1">
                    Register to start analyzing PDF, Word, and Excel documents right away.
                  </p>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <Input
                    label="Full Name"
                    type="text"
                    icon={User}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Mehta"
                    required
                  />

                  <Input
                    label="Email Address"
                    type="email"
                    icon={Mail}
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="aarav@company.com"
                    required
                  />

                  <Input
                    label="Password"
                    type={showRegisterPassword ? 'text' : 'password'}
                    icon={Lock}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword((s) => !s)}
                        aria-label={showRegisterPassword ? 'Hide password' : 'Show password'}
                        className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    }
                  />

                  <Input
                    label="Confirm Password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    icon={Lock}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((s) => !s)}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                        className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    }
                  />

                  <label className="flex items-start gap-2.5 text-xs text-teal/80 dark:text-sage-light cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 rounded border-sage text-teal focus:ring-coral"
                    />
                    <span>
                      I agree to the DocPoint{' '}
                      <span className="font-semibold text-teal dark:text-canvas">
                        Terms &amp; Conditions
                      </span>{' '}
                      and Privacy Policy.
                    </span>
                  </label>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={submitting}
                    iconRight={ArrowRight}
                  >
                    {submitting ? 'Creating Account...' : 'Create Account'}
                  </Button>
                </form>

                <p className="text-center text-xs sm:text-sm text-teal/75 dark:text-sage-light pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('login');
                      setAuthError('');
                    }}
                    className="font-semibold text-coral-dark dark:text-coral hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
