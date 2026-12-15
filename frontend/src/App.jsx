import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppDataProvider } from './context/AppDataContext';
import { AuthModalProvider } from './context/AuthModalContext';
import { AuthenticationModal, ToastContainer } from './components/common';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AppDataProvider>
            <AuthModalProvider>
              <BrowserRouter>
                <AppRoutes />
                <AuthenticationModal />
                <ToastContainer />
              </BrowserRouter>
            </AuthModalProvider>
          </AppDataProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
