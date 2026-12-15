import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, LogOut, Moon, Sliders, Sun, User } from 'lucide-react';
import { Button, Input } from '../../components/common';
import { fadeUp } from '../../constants/animations';
import { useTheme } from '../../context/ThemeContext';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { authService, getApiErrorMessage } from '../../services/api';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, setUser, logoutUser } = useAppData();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user.full_name || user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [defaultSummaryLength, setDefaultSummaryLength] = useState('Balanced');
  const [emailDigest, setEmailDigest] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateMe({ full_name: name, email });
      setUser(res.data);
      addToast({
        title: 'Account updated',
        description: 'Your profile details have been saved.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Update failed',
        description: getApiErrorMessage(err),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      addToast({
        title: 'Invalid password',
        description: 'Enter your current password and a new password of at least 8 characters.',
      });
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      addToast({
        title: 'Password updated',
        description: 'Your password change has been saved.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Password update failed',
        description: getApiErrorMessage(err),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    addToast({
      title: 'Signed out',
      description: 'You have been signed out of DocPoint.',
    });
    navigate('/', { replace: true });
  };

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      custom={0}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8"
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
          Account
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-teal dark:text-canvas mt-1">
          Account Settings
        </h1>
        <p className="text-sm sm:text-base text-teal/75 dark:text-sage-light mt-1">
          Manage your profile details, password, appearance, and AI analysis preferences.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Profile & Password */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="p-6 rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/55 dark:border-teal-light shadow-soft space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-coral" />
              <h2 className="font-serif text-xl text-teal dark:text-canvas">
                Profile Details
              </h2>
            </div>

            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Button type="submit" variant="primary" size="md" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>

          <form
            onSubmit={handlePasswordUpdate}
            className="p-6 rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/55 dark:border-teal-light shadow-soft space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-coral" />
              <h2 className="font-serif text-xl text-teal dark:text-canvas">
                Password Management
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <Button type="submit" variant="outline" size="md" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </div>

        {/* Right: Preferences & Logout */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/55 dark:border-teal-light shadow-soft space-y-5">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-coral" />
              <h2 className="font-serif text-xl text-teal dark:text-canvas">
                Account Preferences
              </h2>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-teal/70 dark:text-sage-light">
                Theme
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    theme === 'light'
                      ? 'bg-teal text-canvas border-teal'
                      : 'bg-canvas dark:bg-teal-deep text-teal dark:text-sage-light border-sage/50 dark:border-teal-light'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    theme === 'dark'
                      ? 'bg-teal text-canvas border-teal'
                      : 'bg-canvas dark:bg-teal-deep text-teal dark:text-sage-light border-sage/50 dark:border-teal-light'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  Dark
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-teal/70 dark:text-sage-light">
                Default Summary Depth
              </label>
              <select
                value={defaultSummaryLength}
                onChange={(e) => setDefaultSummaryLength(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-sage/70 dark:border-teal-light bg-canvas dark:bg-teal-deep text-sm text-teal dark:text-canvas"
              >
                <option value="Concise">Concise (Quick Scan)</option>
                <option value="Balanced">Balanced (Recommended)</option>
                <option value="Detailed">Detailed (Deep Analysis)</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-sm text-teal/85 dark:text-sage-light">
                Email analysis summary notifications
              </span>
              <input
                type="checkbox"
                checked={emailDigest}
                onChange={(e) => setEmailDigest(e.target.checked)}
                className="rounded border-sage text-teal focus:ring-coral"
              />
            </label>
          </div>

          <div className="p-6 rounded-2xl bg-peach-light/65 dark:bg-teal/75 border border-peach dark:border-teal-light space-y-3">
            <h3 className="font-serif text-lg text-teal dark:text-canvas">
              Session Control
            </h3>
            <p className="text-xs text-teal/75 dark:text-sage-light">
              Sign out of your DocPoint session and return to the public homepage.
            </p>
            <Button
              type="button"
              variant="outline"
              size="md"
              icon={LogOut}
              onClick={handleLogout}
              className="w-full"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
