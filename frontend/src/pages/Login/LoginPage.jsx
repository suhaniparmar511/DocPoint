import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button, Input } from '../../components/common';
import { AuthShell } from '../../components/layout/AuthShell';
import { ILLUSTRATIONS } from '../../constants/theme';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { authService, getApiErrorMessage } from '../../services/api';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const { setAuthSession } = useAppData();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const response = await authService.login({
        email,
        password,
        remember_me: remember,
      });
      setAuthSession(response.data);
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

  const handleGoogleVisual = () => {
    addToast({
      title: 'Google Sign-In (UI Preview)',
      description: 'OAuth integration will connect in the backend phase.',
    });
  };

  return (
    <AuthShell
      illustration={ILLUSTRATIONS.secureServer}
      illustrationAlt="Secure DocPoint workspace illustration"
      sideTitle="Clarity for every document you open"
      sideSubtitle="Sign in to review summaries, query spreadsheets, and collaborate inside your calm DocPoint workspace."
    >
      <div className="space-y-5">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas">
            Welcome Back
          </h1>
          <p className="text-xs sm:text-sm text-teal/75 dark:text-sage-light mt-1">
            Sign in to continue to your DocPoint workspace.
          </p>
        </div>

        {authError && (
          <div className="p-3 rounded-xl bg-coral/15 border border-coral/45 flex items-start gap-2 text-xs font-medium text-coral-dark dark:text-coral">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />

          <Input
            label="Password"
            type={showLoginPassword ? 'text' : 'password'}
            icon={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowLoginPassword((s) => !s)}
                aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
              >
                {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
          <Link
            to="/"
            className="font-semibold text-coral-dark dark:text-coral hover:underline"
          >
            Return to Home
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
