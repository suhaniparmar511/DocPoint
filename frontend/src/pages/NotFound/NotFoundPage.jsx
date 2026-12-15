import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { Button } from '../../components/common';
import { ILLUSTRATIONS } from '../../constants/theme';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 bg-canvas dark:bg-teal-deep">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="p-6 rounded-2xl bg-peach-light/70 dark:bg-teal border border-peach dark:border-teal-light">
          <img
            src={ILLUSTRATIONS.missingPiece}
            alt="Page not found illustration"
            className="w-64 h-48 mx-auto object-contain"
          />
        </div>
        <div>
          <span className="font-brand text-3xl text-coral tracking-wider">404</span>
          <h1 className="font-serif text-3xl sm:text-4xl text-teal dark:text-canvas mt-1">
            This page is missing
          </h1>
          <p className="text-sm text-teal/75 dark:text-sage-light mt-2">
            The DocPoint document or route you requested could not be located.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="outline" icon={Home}>
              Back to Home
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button icon={ArrowLeft}>Open Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
