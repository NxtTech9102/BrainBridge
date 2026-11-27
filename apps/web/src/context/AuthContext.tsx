'use client';

import {
  createContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { setStoredAuthToken, useSession } from '../lib/authClient';
import { getMyProfile } from '../services/studentService';
import type { AuthSessionData, AuthUser, Student } from '../types';

export interface AuthContextValue {
  session: AuthSessionData | null;
  user: AuthUser | null;
  isPending: boolean;
  error: Error | null;
  isAuthenticated: boolean;
  refetch: () => Promise<void> | void;
  refreshSession: (newToken?: string | null) => Promise<void>;
  profile: Student | null;
  setProfile: (profile: Student | null) => void;
  profileLoading: boolean;
  hasProfile: boolean;
  refreshProfile: () => Promise<Student | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending, error, refetch } = useSession();

  const typedSession = session as AuthSessionData | null;
  const user: AuthUser | null = typedSession?.user ?? null;
  const userId = user?.id ?? null;
  const isAuthenticated = Boolean(user);

  const [profile, setProfile] = useState<Student | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);

  useEffect(() => {
    const token = typedSession?.session?.token;
    if (token) {
      setStoredAuthToken(token);
    }
  }, [typedSession]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token') ?? params.get('auth_token');
    if (urlToken) {
      setStoredAuthToken(urlToken);
      params.delete('token');
      params.delete('auth_token');
      const newSearch = params.toString();
      const newUrl =
        window.location.pathname +
        (newSearch ? `?${newSearch}` : '') +
        window.location.hash;
      window.history.replaceState({}, '', newUrl);
      void refetch();
    }
  }, [refetch]);

  const refreshProfile = useCallback(async (): Promise<Student | null> => {
    if (!userId) {
      setProfile(null);
      setLoadedForUserId(null);
      return null;
    }

    setProfileLoading(true);
    try {
      const data = await getMyProfile();
      setProfile(data);
      return data;
    } catch {
      setProfile(null);
      return null;
    } finally {
      setProfileLoading(false);
      setLoadedForUserId(userId);
    }
  }, [userId]);

  const refreshSession = useCallback(
    async (newToken?: string | null): Promise<void> => {
      if (newToken) {
        setStoredAuthToken(newToken);
      }
      await refetch();
      await refreshProfile();
    },
    [refetch, refreshProfile]
  );

  useEffect(() => {
    if (isPending) return;
    let ignore = false;

    async function syncProfile() {
      if (!userId) {
        if (!ignore) {
          setProfile(null);
          setLoadedForUserId(null);
          setProfileLoading(false);
        }
        return;
      }

      try {
        const data = await getMyProfile();
        if (!ignore) {
          setProfile(data);
        }
      } catch {
        if (!ignore) {
          setProfile(null);
        }
      } finally {
        if (!ignore) {
          setProfileLoading(false);
          setLoadedForUserId(userId);
        }
      }
    }

    void syncProfile();

    return () => {
      ignore = true;
    };
  }, [isPending, userId]);

  return (
    <AuthContext.Provider
      value={{
        session: typedSession,
        user,
        isPending,
        error: error ?? null,
        isAuthenticated,
        refetch,
        refreshSession,
        profile,
        setProfile,
        profileLoading:
          isPending ||
          profileLoading ||
          (Boolean(userId) && loadedForUserId !== userId),
        hasProfile: Boolean(profile),
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
