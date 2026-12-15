import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

const AuthModalContext = createContext();

export function AuthModalProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('login');
  const pendingActionRef = useRef(null);

  const openAuthModal = useCallback((tab = 'login', onSuccess = null) => {
    setActiveTab(tab === 'register' ? 'register' : 'login');
    pendingActionRef.current = typeof onSuccess === 'function' ? onSuccess : null;
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
    pendingActionRef.current = null;
  }, []);

  const completeAuthSuccess = useCallback(() => {
    const callback = pendingActionRef.current;
    pendingActionRef.current = null;
    setIsOpen(false);
    if (callback) {
      // Allow modal exit transition to begin before running preserved action
      setTimeout(() => callback(), 120);
    }
  }, []);

  return (
    <AuthModalContext.Provider
      value={{
        isOpen,
        activeTab,
        setActiveTab,
        openAuthModal,
        closeAuthModal,
        completeAuthSuccess,
      }}
    >
      {children}
    </AuthModalContext.Provider>
  );
}

export const useAuthModal = () => useContext(AuthModalContext);
