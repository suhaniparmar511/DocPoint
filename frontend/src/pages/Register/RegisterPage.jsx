import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Button, Input } from '../../components/common';
import { AuthShell } from '../../components/layout/AuthShell';
import { ILLUSTRATIONS } from '../../constants/theme';
import { useToast } from '../../context/ToastContext';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState('');
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password && confirmPassword && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }
    setError('');
    addToast({
      title: 'Account Created (Preview Mode)',
      description: 'Welcome to DocPoint! Exploring with sample workspace data.',
      variant: 'success',
    });
    navigate('/dashboard');
  };

  const handleGoogleVisual = () => {
    addToast({
      title: 'Google Registration (UI Preview)',
      description: 'OAuth integration will connect in the backend phase.',
    });
  };

  return (
    <AuthShell
      illustration={ILLUSTRATIONS.morningWork}
      illustrationAlt="DocPoint workspace productivity illustration"
      sideTitle="Build your intelligent document library"
      sideSubtitle="Organize PDFs, Word files, and Excel workbooks with AI-assisted summaries, flashcards, and structured insights."
    >
      <div className="space-y-5">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas">
            Create Your Account
          </h1>
          <p className="text-xs sm:text-sm text-teal/75 dark:text-sage-light mt-1">
            Get started with DocPoint in seconds.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@company.com"
            required
          />

          <Input
            label="Password"
            type={showRegisterPassword ? 'text' : 'password'}
            icon={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowRegisterPassword((s) => !s)}
                aria-label={showRegisterPassword ? 'Hide password' : 'Show password'}
                className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
              >
                {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
            error={error}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((s) => !s)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="p-1 text-teal/70 hover:text-teal dark:text-sage-light"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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

          <Button type="submit" size="lg" className="w-full" iconRight={ArrowRight}>
            Create Account
          </Button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-sage/45 dark:border-teal-light/60" />
          <span className="mx-3 text-[11px] font-semibold uppercase tracking-widest text-teal/60 dark:text-sage-light/70">
            OR
          </span>
          <div className="flex-grow border-t border-sage/45 dark:border-teal-light/60" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          onClick={handleGoogleVisual}
        >
          <span className="w-4 h-4 rounded-full bg-coral text-teal font-bold text-[11px] inline-flex items-center justify-center mr-1">
            G
          </span>
          Sign up with Google
        </Button>

        <p className="text-center text-xs sm:text-sm text-teal/75 dark:text-sage-light pt-1">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-coral-dark dark:text-coral hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
