import React, { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoadingSpinner } from '../components/common';
import { LandingPage } from '../pages/Landing/LandingPage';
import { HowItWorksPage } from '../pages/Public/HowItWorksPage';
import { AboutPage } from '../pages/Public/AboutPage';
import { FaqPage } from '../pages/Public/FaqPage';
import { NotFoundPage } from '../pages/NotFound/NotFoundPage';

const AnalyzePage = lazy(() =>
  import('../pages/Analyze/AnalyzePage').then((m) => ({ default: m.AnalyzePage }))
);
const HistoryPage = lazy(() =>
  import('../pages/History/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/Settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const DocumentDetailPage = lazy(() =>
  import('../pages/DocumentDetail/DocumentDetailPage').then((m) => ({
    default: m.DocumentDetailPage,
  }))
);

function RouteFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Unified Public & Authenticated Website Layout */}
        <Route element={<PublicLayout />}>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />

          {/* Protected Authenticated Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/analyze" element={<AnalyzePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/document/:id" element={<DocumentDetailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
