'use client';

import { useEffect, useState, type ChangeEvent, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import CollegeClaimForm from '../components/CollegeClaimForm';
import OtpVerificationCard from '../components/OtpVerificationCard';
import SocialAuthButtons from '../components/SocialAuthButtons';
import { useAuth } from '../hooks/useAuth';
import {
  useAuthActions,
  type OtpVerificationType,
} from '../hooks/useAuthActions';
import { getSafeRedirectPath } from '../lib/redirects';
import { getErrorMessage } from '../utils/errors';

type AuthMode = 'college-id' | 'password' | 'email-otp';

export default function SignInView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, refreshSession } = useAuth();
  const {
    signInWithPassword,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithEmailOtp,
    saveAuthToken,
  } = useAuthActions();

  const from = getSafeRedirectPath(searchParams.get('redirect'), '/');

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(from);
    }
  }, [isAuthenticated, router, from]);

  const [authMode, setAuthMode] = useState<AuthMode>('password');
  const [view, setView] = useState<'credentials' | 'otp'>('credentials');
  const [otpType, setOtpType] = useState<OtpVerificationType>('sign-in');

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handlePasswordSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await signInWithPassword(form.email, form.password);

    if (result.ok) {
      if (result.token) saveAuthToken(result.token);
      await refreshSession(result.token);
      router.replace(from);
      return;
    }

    const rawMsg = result.errorMessage ?? '';
    const isUnverified =
      rawMsg.toLowerCase().includes('not verified') ||
      result.errorCode === 'EMAIL_NOT_VERIFIED';

    if (isUnverified) {
      const otpRes = await sendEmailOtp(form.email, 'email-verification');
      if (otpRes.ok) {
        setOtpType('email-verification');
        setView('otp');
      } else {
        setError('Email is not verified. Please request a verification code.');
      }
    } else {
      setError(rawMsg || 'Invalid email or password.');
    }
    setIsLoading(false);
  }

  async function handleOtpRequest(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setError('');
    setIsLoading(true);

    const res = await sendEmailOtp(form.email, 'sign-in');
    if (!res.ok) {
      setError(res.errorMessage ?? 'Could not send verification code.');
      setIsLoading(false);
      return;
    }

    setOtpType('sign-in');
    setView('otp');
    setIsLoading(false);
  }

  async function handleVerifyOtp(otpCode: string) {
    setIsVerifyingOtp(true);
    setOtpError('');

    try {
      const res =
        otpType === 'email-verification'
          ? await verifyEmailOtp(form.email, otpCode)
          : await signInWithEmailOtp(form.email, otpCode);

      if (!res.ok) {
        setOtpError(res.errorMessage ?? 'Invalid or expired code.');
        setIsVerifyingOtp(false);
        return;
      }

      if (res.token) saveAuthToken(res.token);
      await refreshSession(res.token);
      router.replace(from);
    } catch (err) {
      setOtpError(getErrorMessage(err, 'Verification failed. Please try again.'));
      setIsVerifyingOtp(false);
    }
  }

  async function handleResendOtp() {
    const res = await sendEmailOtp(form.email, otpType);
    if (!res.ok) {
      const msg = res.errorMessage ?? 'Could not resend verification code.';
      setOtpError(msg);
      throw new Error(msg);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-900">
          {view === 'otp' ? (
            <OtpVerificationCard
              email={form.email}
              title={
                otpType === 'sign-in'
                  ? 'Sign in with Code'
                  : 'Verify your email'
              }
              subtitle={
                otpType === 'sign-in'
                  ? 'We sent a 6-digit login code to'
                  : 'Your email requires verification. We sent a 6-digit code to'
              }
              onVerify={handleVerifyOtp}
              onResend={handleResendOtp}
              onBack={() => {
                setView('credentials');
                setOtpError('');
              }}
              isVerifying={isVerifyingOtp}
              error={otpError}
              clearError={() => setOtpError('')}
            />
          ) : (
            <>
              <div className="mb-6 text-center">
                <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
                  <GraduationCap size={28} />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Welcome back
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Sign in to your SkillSwap Campus account
                </p>
              </div>

              <div className="mb-4">
                <SocialAuthButtons callbackUrl={from} onError={setError} />
              </div>

              <div className="mb-5 flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                <button
                  type="button"
                  id="tab-signin-college"
                  onClick={() => {
                    setAuthMode('college-id');
                    setError('');
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    authMode === 'college-id'
                      ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  <ShieldCheck size={13} className="text-indigo-500" />
                  College ID
                </button>
                <button
                  type="button"
                  id="tab-signin-password"
                  onClick={() => {
                    setAuthMode('password');
                    setError('');
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    authMode === 'password'
                      ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  <Lock size={13} />
                  Password
                </button>
                <button
                  type="button"
                  id="tab-signin-otp"
                  onClick={() => {
                    setAuthMode('email-otp');
                    setError('');
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    authMode === 'email-otp'
                      ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  <KeyRound size={13} />
                  Email Code
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {authMode === 'college-id' ? (
                <CollegeClaimForm onCancel={() => setAuthMode('password')} />
              ) : authMode === 'password' ? (
                <form
                  id="sign-in-form"
                  onSubmit={(e) => void handlePasswordSubmit(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="signin-email"
                      className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signin-email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                        placeholder="you@university.edu"
                        className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="signin-password"
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('email-otp');
                          setError('');
                        }}
                        className="text-xs text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                      >
                        Sign in with OTP instead
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        required
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-10 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    id="signin-submit"
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-900"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Signing in…
                      </>
                    ) : (
                      'Sign in'
                    )}
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => void handleOtpRequest(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="signin-email-otp"
                      className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signin-email-otp"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                        placeholder="you@university.edu"
                        className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                      We&apos;ll send a secure 6-digit one-time code to this
                      address.
                    </p>
                  </div>

                  <button
                    type="submit"
                    id="signin-otp-submit"
                    disabled={isLoading || !form.email.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-900"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Sending One-Time Code…
                      </>
                    ) : (
                      'Send Login Code (OTP)'
                    )}
                  </button>
                </form>
              )}

              <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
                Don&apos;t have an account?{' '}
                <Link
                  href="/sign-up"
                  className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  Create one
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
