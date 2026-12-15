import React, { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { useAuthModal } from '../context/AuthModalContext';

export function ProtectedRoute() {
  const { isAuthenticated } = useAppData();
  const { openAuthModal } = useAuthModal();

  useEffect(() => {
    if (!isAuthenticated) {
      openAuthModal('login');
    }
  }, [isAuthenticated, openAuthModal]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
