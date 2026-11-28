'use client';

import { useCallback } from 'react';

import {
  authClient,
  setStoredAuthToken,
  signIn,
  signOut,
  signUp,
} from '../lib/authClient';
import { getPublicApiUrl } from '../lib/env';
import {
  claimAccountLookup,
  claimAccountSendOtp,
  claimAccountVerify,
} from '../services/claimAccountService';
import { useAppDispatch } from '../store';
import { signOutLocal } from '../store/authFlowSlice';
import type {
  ClaimAccountLookupResponse,
  ClaimAccountParams,
  ClaimAccountSendOtpResponse,
  ClaimAccountVerifyParams,
  ClaimAccountVerifyResponse,
} from '../types';
import { getErrorMessage } from '../utils/errors';

export type SocialProvider = 'google' | 'facebook';
export type OtpVerificationType = 'sign-in' | 'email-verification';

interface AuthActionResult {
  ok: boolean;
  token?: string;
  errorMessage?: string;
  errorCode?: string;
  redirectUrl?: string;
}

export interface UseAuthActionsResult {
  apiUrl: string;
  saveAuthToken: (token: string | null | undefined) => void;
  signOutUser: () => Promise<void>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signUpWithPassword: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  sendEmailOtp: (
    email: string,
    type: OtpVerificationType
  ) => Promise<AuthActionResult>;
  verifyEmailOtp: (
    email: string,
    otp: string
  ) => Promise<AuthActionResult>;
  signInWithEmailOtp: (
    email: string,
    otp: string
  ) => Promise<AuthActionResult>;
  signInWithSocialProvider: (
    provider: SocialProvider,
    callbackURL: string
  ) => Promise<AuthActionResult>;
  lookupClaimAccount: (
    params: ClaimAccountParams
  ) => Promise<ClaimAccountLookupResponse>;
  sendClaimAccountOtp: (
    params: ClaimAccountParams
  ) => Promise<ClaimAccountSendOtpResponse>;
  verifyClaimAccount: (
    params: ClaimAccountVerifyParams
  ) => Promise<ClaimAccountVerifyResponse>;
}

interface AuthResponsePayload {
  token?: string | null;
  url?: string;
  session?: { token?: string | null };
}

function extractToken(
  data: AuthResponsePayload | null | undefined
): string | undefined {
  return data?.token ?? data?.session?.token ?? undefined;
}

export function useAuthActions(): UseAuthActionsResult {
  const dispatch = useAppDispatch();
  const apiUrl = getPublicApiUrl();

  const saveAuthToken = useCallback((token: string | null | undefined) => {
    setStoredAuthToken(token);
  }, []);

  const signOutUser = useCallback(async () => {
    setStoredAuthToken(null);
    dispatch(signOutLocal());
    await signOut();
  }, [dispatch]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          return {
            ok: false,
            errorMessage: res.error.message ?? 'Invalid email or password.',
            errorCode: res.error.code,
          };
        }
        const token = extractToken(res.data);
        if (token) setStoredAuthToken(token);
        return { ok: true, token };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(err, 'Invalid email or password.'),
        };
      }
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      try {
        const res = await signUp.email({
          name: params.name.trim(),
          email: params.email.trim(),
          password: params.password,
        });
        if (res.error) {
          return {
            ok: false,
            errorMessage:
              res.error.message ?? 'Could not create account. Please try again.',
            errorCode: res.error.code,
          };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(
            err,
            'Could not create account. Please try again.'
          ),
        };
      }
    },
    []
  );

  const sendEmailOtp = useCallback(
    async (
      email: string,
      type: OtpVerificationType
    ): Promise<AuthActionResult> => {
      try {
        const res = await authClient.emailOtp.sendVerificationOtp({
          email: email.trim(),
          type,
        });
        if (res.error) {
          return {
            ok: false,
            errorMessage:
              res.error.message ?? 'Could not send verification code.',
            errorCode: res.error.code,
          };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(
            err,
            'Could not send verification code.'
          ),
        };
      }
    },
    []
  );

  const verifyEmailOtp = useCallback(
    async (email: string, otp: string): Promise<AuthActionResult> => {
      try {
        const res = await authClient.emailOtp.verifyEmail({
          email: email.trim(),
          otp,
        });
        if (res.error) {
          return {
            ok: false,
            errorMessage:
              res.error.message ?? 'Invalid or expired verification code.',
            errorCode: res.error.code,
          };
        }
        const token = extractToken(res.data);
        if (token) setStoredAuthToken(token);
        return { ok: true, token };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(
            err,
            'Verification failed. Please check the code and try again.'
          ),
        };
      }
    },
    []
  );

  const signInWithEmailOtp = useCallback(
    async (email: string, otp: string): Promise<AuthActionResult> => {
      try {
        const res = await authClient.signIn.emailOtp({
          email: email.trim(),
          otp,
        });
        if (res.error) {
          return {
            ok: false,
            errorMessage:
              res.error.message ?? 'Invalid or expired sign-in code.',
            errorCode: res.error.code,
          };
        }
        const token = extractToken(res.data);
        if (token) setStoredAuthToken(token);
        return { ok: true, token };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(
            err,
            'Verification failed. Please try again.'
          ),
        };
      }
    },
    []
  );

  const signInWithSocialProvider = useCallback(
    async (
      provider: SocialProvider,
      callbackURL: string
    ): Promise<AuthActionResult> => {
      try {
        const res = await authClient.signIn.social({
          provider,
          callbackURL,
        });
        const payload = res.data as AuthResponsePayload | undefined;
        if (payload?.url) {
          return { ok: true, redirectUrl: payload.url };
        }
        if (res.error) {
          return {
            ok: false,
            errorMessage: res.error.message ?? `Could not connect to ${provider}.`,
            errorCode: res.error.code,
          };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorMessage: getErrorMessage(
            err,
            `Could not connect to ${provider}.`
          ),
        };
      }
    },
    []
  );

  const lookupClaimAccount = useCallback(
    (params: ClaimAccountParams) => claimAccountLookup(params),
    []
  );

  const sendClaimAccountOtp = useCallback(
    (params: ClaimAccountParams) => claimAccountSendOtp(params),
    []
  );

  const verifyClaimAccount = useCallback(
    (params: ClaimAccountVerifyParams) => claimAccountVerify(params),
    []
  );

  return {
    apiUrl,
    saveAuthToken,
    signOutUser,
    signInWithPassword,
    signUpWithPassword,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithEmailOtp,
    signInWithSocialProvider,
    lookupClaimAccount,
    sendClaimAccountOtp,
    verifyClaimAccount,
  };
}
