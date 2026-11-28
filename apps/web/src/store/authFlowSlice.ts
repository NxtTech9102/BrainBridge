import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthSessionData, AuthUser, Student } from '../types';

export type AuthFlowStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AuthFlowState {
  hydrated: boolean;
  status: AuthFlowStatus;
  session: AuthSessionData | null;
  user: AuthUser | null;
  profile: Student | null;
  profileLoading: boolean;
  loadedForUserId: string | null;
  error: string | null;
}

const initialState: AuthFlowState = {
  hydrated: false,
  status: 'idle',
  session: null,
  user: null,
  profile: null,
  profileLoading: false,
  loadedForUserId: null,
  error: null,
};

const authFlowSlice = createSlice({
  name: 'authFlow',
  initialState,
  reducers: {
    setAuthSession(
      state,
      action: PayloadAction<{
        session: AuthSessionData | null;
        isPending: boolean;
        error: string | null;
      }>
    ) {
      const { session, isPending, error } = action.payload;
      state.session = session;
      state.user = session?.user ?? null;
      if (isPending) {
        state.status = 'loading';
      } else {
        state.hydrated = true;
        state.status = error ? 'error' : 'ready';
      }
      state.error = error;

      if (!isPending && !session?.user) {
        state.profile = null;
        state.profileLoading = false;
        state.loadedForUserId = null;
      }
    },
    setProfileLoading(state, action: PayloadAction<boolean>) {
      state.profileLoading = action.payload;
    },
    setStudentProfile(
      state,
      action: PayloadAction<{ profile: Student | null; userId: string | null }>
    ) {
      state.profile = action.payload.profile;
      state.loadedForUserId = action.payload.userId;
      state.profileLoading = false;
    },
    signOutLocal(state) {
      state.hydrated = true;
      state.status = 'ready';
      state.session = null;
      state.user = null;
      state.profile = null;
      state.profileLoading = false;
      state.loadedForUserId = null;
      state.error = null;
    },
  },
});

export const {
  setAuthSession,
  setProfileLoading,
  setStudentProfile,
  signOutLocal,
} = authFlowSlice.actions;

export const authFlowReducer = authFlowSlice.reducer;
