import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AUTH_USER_KEY,
  REFRESH_TOKEN_KEY,
  TOKEN_KEY,
  authService,
  documentService,
} from '../services/api';

const AppDataContext = createContext();

function normalizeUser(apiUser) {
  if (!apiUser) return null;
  return {
    id: apiUser.id,
    name: apiUser.full_name || apiUser.name || 'DocPoint User',
    full_name: apiUser.full_name || apiUser.name || 'DocPoint User',
    email: apiUser.email,
    role: 'Member',
    created_at: apiUser.created_at,
  };
}

export function AppDataProvider({ children }) {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const [user, setUserState] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_USER_KEY);
      const token = localStorage.getItem(TOKEN_KEY);
      if (saved && token) {
        return JSON.parse(saved);
      }
      return null;
    } catch {
      return null;
    }
  });

  const isAuthenticated = Boolean(user && localStorage.getItem(TOKEN_KEY));

  const fetchDocuments = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    setLoadingDocs(true);
    try {
      const res = await documentService.list();
      const list = Array.isArray(res.data) ? res.data : [];
      setDocuments(list);
      setSelectedDocId((prev) => {
        if (prev && list.some((d) => d.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch {
      // Errors handled by interceptors or calling pages
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  const clearAuthState = useCallback(() => {
    setUserState(null);
    setDocuments([]);
    setSelectedDocId(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleExpired = () => clearAuthState();
    window.addEventListener('docpoint:auth-expired', handleExpired);
    return () => window.removeEventListener('docpoint:auth-expired', handleExpired);
  }, [clearAuthState]);

  // Verify session and load user's documents on startup when token exists
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    authService
      .me()
      .then((res) => {
        const normalized = normalizeUser(res.data);
        setUserState(normalized);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalized));
        fetchDocuments();
      })
      .catch(() => {
        // Interceptor handles 401 refresh/expiry
      });
  }, [fetchDocuments]);

  const setAuthSession = useCallback(
    ({ access_token, refresh_token, user: apiUser }) => {
      const normalized = normalizeUser(apiUser);
      try {
        if (access_token) localStorage.setItem(TOKEN_KEY, access_token);
        if (refresh_token) localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore storage errors
      }
      setUserState(normalized);
      fetchDocuments();
    },
    [fetchDocuments]
  );

  const logoutUser = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_KEY)) {
        await authService.logout();
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  const upsertDocument = useCallback((doc) => {
    setDocuments((prev) => {
      const idx = prev.findIndex((d) => d.id === doc.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = doc;
        return copy;
      }
      return [doc, ...prev];
    });
    setSelectedDocId(doc.id);
  }, []);

  const removeDocument = useCallback((id) => {
    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      setSelectedDocId((curr) => (curr === id ? remaining[0]?.id || null : curr));
      return remaining;
    });
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        documents,
        loadingDocs,
        fetchDocuments,
        selectedDocId,
        setSelectedDocId,
        upsertDocument,
        removeDocument,
        user: user || {
          name: 'Guest User',
          email: 'Guest Mode',
          role: 'Guest',
        },
        isAuthenticated,
        setAuthSession,
        logoutUser,
        setUser: (updated) => {
          const normalized = normalizeUser(updated);
          setUserState(normalized);
          try {
            localStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalized));
          } catch {
            // Ignore storage errors
          }
        },
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export const useAppData = () => useContext(AppDataContext);
