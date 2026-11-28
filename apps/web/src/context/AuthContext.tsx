'use client';

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';

import { setStoredAuthToken, useSession } from '../lib/authClient';
import { getMyProfile } from '../services/studentService';
import { useAppDispatch, useAppSelector } from '../store';
import {
  setAuthSession,
  setProfileLoading,
  setStudentProfile,
} from '../store/authFlowSlice';
import { upsertStudentCache } from '../store/studentsCacheSlice';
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
  const dispatch = useAppDispatch();
  const { data: session, isPending, error, refetch } = useSession();

  const authState = useAppSelector((state) => state.authFlow);
  const typedSession = session as AuthSessionData | null;
  const user: AuthUser | null = typedSession?.user ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    dispatch(
      setAuthSession({
        session: typedSession,
        isPending,
        error: error ? error.message : null,
      })
    );
  }, [dispatch, typedSession, isPending, error]);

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

  const setProfile = useCallback(
    (nextProfile: Student | null) => {
      dispatch(setStudentProfile({ profile: nextProfile, userId }));
      if (nextProfile) {
        dispatch(upsertStudentCache(nextProfile));
      }
    },
    [dispatch, userId]
  );

  const refreshProfile = useCallback(async (): Promise<Student | null> => {
    if (!userId) {
      dispatch(setStudentProfile({ profile: null, userId: null }));
      return null;
    }

    dispatch(setProfileLoading(true));
    try {
      const data = await getMyProfile();
      dispatch(setStudentProfile({ profile: data, userId }));
      if (data) {
        dispatch(upsertStudentCache(data));
      }
      return data;
    } catch {
      dispatch(setStudentProfile({ profile: null, userId }));
      return null;
    }
  }, [dispatch, userId]);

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
          dispatch(setStudentProfile({ profile: null, userId: null }));
        }
        return;
      }

      dispatch(setProfileLoading(true));
      try {
        const data = await getMyProfile();
        if (!ignore) {
          dispatch(setStudentProfile({ profile: data, userId }));
          if (data) {
            dispatch(upsertStudentCache(data));
          }
        }
      } catch {
        if (!ignore) {
          dispatch(setStudentProfile({ profile: null, userId }));
        }
      }
    }

    void syncProfile();

    return () => {
      ignore = true;
    };
  }, [dispatch, isPending, userId]);

  const value = useMemo<AuthContextValue>(() => {
    const resolvedUser = authState.user ?? user;
    const resolvedUserId = resolvedUser?.id ?? null;
    return {
      session: authState.session ?? typedSession,
      user: resolvedUser,
      isPending,
      error: error ?? null,
      isAuthenticated: Boolean(resolvedUser),
      refetch,
      refreshSession,
      profile: authState.profile,
      setProfile,
      profileLoading:
        isPending ||
        authState.profileLoading ||
        (Boolean(resolvedUserId) && authState.loadedForUserId !== resolvedUserId),
      hasProfile: Boolean(authState.profile),
      refreshProfile,
    };
  }, [
    authState,
    user,
    typedSession,
    isPending,
    error,
    refetch,
    refreshSession,
    setProfile,
    refreshProfile,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
