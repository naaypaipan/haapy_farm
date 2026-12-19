'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthSessionResponse, AuthUserDTO, LoginInput } from '@happy-farm/shared';
import { apiRequest, setAccessToken } from '@/lib/api';

interface AuthContextValue {
  user: AuthUserDTO | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<AuthUserDTO>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const session = await apiRequest<AuthSessionResponse>('/api/auth/refresh', {
        method: 'POST',
        skipAuthRefresh: true,
      });
      setAccessToken(session.accessToken);
      setUser(session.user);
    } catch {
      setAccessToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (input: LoginInput): Promise<AuthUserDTO> => {
    const session = await apiRequest<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthRefresh: true,
    });
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      });
    } catch {
      // Ignore network errors during logout
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiRequest<AuthUserDTO>('/api/auth/me');
      setUser(me);
    } catch {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

