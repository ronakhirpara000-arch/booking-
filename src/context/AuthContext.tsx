import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../services/api';
import type { UserProfile, WatchHistoryEntry, WatchlistEntry } from '../types/media';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  adminSetupRequired: boolean;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (name: string, email: string, password: string) => Promise<UserProfile>;
  bootstrapAdmin: (name: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
  isInWatchlist: (itemId: string, slug?: string) => boolean;
  toggleWatchlist: (entry: {
    itemId: string;
    itemType: 'movie' | 'series';
    slug: string;
    title: string;
  }) => Promise<boolean>;
  recordWatchProgress: (entry: Omit<WatchHistoryEntry, 'watchedAt'>) => Promise<void>;
  updateWatchlistState: (watchlist: WatchlistEntry[]) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await api.getAdminStatus();
      setAdminSetupRequired(status.adminSetupRequired);
    } catch {
      // Ignore transient failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshAdminStatus();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshAdminStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.register({ name, email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const bootstrapAdmin = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.bootstrapAdmin({ name, email, password });
    setAuthToken(res.token);
    setUser(res.user);
    setAdminSetupRequired(false);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    showToast('Signed out of Movie Love.', 'info');
  }, [showToast]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.me();
      setUser(res.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const updateWatchlistState = useCallback((watchlist: WatchlistEntry[]) => {
    setUser((prev) => (prev ? { ...prev, watchlist } : prev));
  }, []);

  const isInWatchlist = useCallback(
    (itemId: string, slug?: string) => {
      if (!user) return false;
      return user.watchlist.some((w) => w.itemId === itemId || (slug && w.slug === slug));
    },
    [user]
  );

  const toggleWatchlist = useCallback(
    async (entry: {
      itemId: string;
      itemType: 'movie' | 'series';
      slug: string;
      title: string;
    }) => {
      if (!user) {
        showToast('Sign in to save titles to your Watchlist.', 'info');
        return false;
      }
      const alreadySaved = isInWatchlist(entry.itemId, entry.slug);
      try {
        const res = alreadySaved
          ? await api.removeWatchlist(entry.itemId)
          : await api.addWatchlist({
              itemId: entry.itemId,
              itemType: entry.itemType,
              slug: entry.slug,
            });
        updateWatchlistState(res.watchlist);
        showToast(
          alreadySaved
            ? `Removed "${entry.title}" from Watchlist.`
            : `Added "${entry.title}" to Watchlist.`,
          'success'
        );
        return !alreadySaved;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not update Watchlist.', 'error');
        return alreadySaved;
      }
    },
    [user, isInWatchlist, showToast, updateWatchlistState]
  );

  const recordWatchProgress = useCallback(
    async (entry: Omit<WatchHistoryEntry, 'watchedAt'>) => {
      if (!user) return;
      try {
        const res = await api.saveWatchHistory(entry);
        setUser((prev) => (prev ? { ...prev, watchHistory: res.watchHistory } : prev));
      } catch {
        // Ignore silent progress save errors
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        adminSetupRequired,
        toast,
        showToast,
        login,
        register,
        bootstrapAdmin,
        logout,
        refreshUser,
        refreshAdminStatus,
        isInWatchlist,
        toggleWatchlist,
        recordWatchProgress,
        updateWatchlistState,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 border px-5 py-3.5 text-sm font-medium shadow-2xl transition-all ${
            toast.tone === 'error'
              ? 'border-[#E32636]/60 bg-[#171717] text-white'
              : toast.tone === 'success'
                ? 'border-[#D8B447]/60 bg-[#171717] text-white'
                : 'border-white/15 bg-[#171717] text-white'
          }`}
        >
          <span
            className={`text-xs font-semibold uppercase tracking-wider ${
              toast.tone === 'error'
                ? 'text-[#E32636]'
                : toast.tone === 'success'
                  ? 'text-[#D8B447]'
                  : 'text-[#087CF0]'
            }`}
          >
            {toast.tone === 'error' ? 'Notice' : toast.tone === 'success' ? 'Saved' : 'Info'}
          </span>
          <span className="text-white/90">{toast.text}</span>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
