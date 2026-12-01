'use client';

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import AuthSplitShell, { AuthSuccessCard } from '../components/AuthSplitShell';
import OtpVerificationCard from '../components/OtpVerificationCard';
import SocialAuthButtons from '../components/SocialAuthButtons';
import ScrollReveal from '../components/motion/ScrollReveal';
import SplitTextReveal from '../components/motion/SplitTextReveal';
import { useAuth } from '../hooks/useAuth';
import {
  useAuthActions,
  type OtpVerificationType,
} from '../hooks/useAuthActions';
import { buildAuthHref, getSafeRedirectPath } from '../lib/redirects';
import { getErrorMessage } from '../utils/errors';

type AuthMode = 'password' | 'email-otp';

export interface SignInViewProps {
  initialRedirect?: string;
}

export default function SignInView({ initialRedirect }: SignInViewProps) {
  const router = useRouter();
  const { isAuthenticated, refreshSession } = useAuth();
  const {
    signInWithPassword,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithEmailOtp,
    saveAuthToken,
  } = useAuthActions();

  const rawRedirect = initialRedirect ?? null;
  const from = getSafeRedirectPath(rawRedirect, '/');
  const signUpHref = buildAuthHref('/sign-up', rawRedirect);
  const claimHref = buildAuthHref('/claim-account', rawRedirect);

  const [authMode, setAuthMode] = useState<AuthMode>('password');
  const [view, setView] = useState<'credentials' | 'otp'>('credentials');
  const [otpType, setOtpType] = useState<OtpVerificationType>('sign-in');
  const [authSuccess, setAuthSuccess] = useState(false);

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && !authSuccess) {
      router.replace(from);
    }
  }, [isAuthenticated, authSuccess, router, from]);

  function completeSignIn() {
    setAuthSuccess(true);
    redirectTimerRef.current = window.setTimeout(() => {
      router.replace(from);
    }, 500);
  }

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
      completeSignIn();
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
      completeSignIn();
    } catch (err) {
      setOtpError(
        getErrorMessage(err, 'Verification failed. Please try again.')
      );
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
    <AuthSplitShell alternateHref={signUpHref} alternateLabel="Create Account">
      {authSuccess ? (
        <AuthSuccessCard
          title="Welcome back"
          subtitle="Authenticated successfully. Redirecting to your workspace…"
        />
      ) : view === 'otp' ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <OtpVerificationCard
            email={form.email}
            title={
              otpType === 'sign-in' ? 'Sign in with Code' : 'Verify your email'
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
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1">
            <SplitTextReveal
              as="h1"
              mode="intro"
              maxDelayMs={240}
              ariaLabel="Welcome back"
              className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              Welcome back
            </SplitTextReveal>
            <ScrollReveal mode="intro" delayMs={70}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Sign in to access your BrainBridge exchanges.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal mode="intro" delayMs={120}>
            <div className="space-y-4">
              <SocialAuthButtons callbackUrl={from} onError={setError} />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {authMode === 'password' ? (
            <form
              id="sign-in-form"
              onSubmit={(e) => void handlePasswordSubmit(e)}
              className="space-y-3"
              noValidate
            >
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-1 block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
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
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="signin-password"
                    className="block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    id="tab-signin-otp"
                    onClick={() => {
                      setAuthMode('email-otp');
                      setError('');
                    }}
                    className="cursor-pointer text-xs font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Sign in with OTP instead
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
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
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-10 font-mono text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                id="signin-submit"
                type="submit"
                disabled={isLoading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-950"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => void handleOtpRequest(e)}
              className="space-y-3"
              noValidate
            >
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="signin-email-otp"
                    className="block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
                  >
                    Email address
                  </label>
                  <button
                    type="button"
                    id="tab-signin-password"
                    onClick={() => {
                      setAuthMode('password');
                      setError('');
                    }}
                    className="cursor-pointer text-xs font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Use password instead
                  </button>
                </div>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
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
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  We&apos;ll send a secure 6-digit one-time code to this address.
                </p>
              </div>

              <button
                type="submit"
                id="signin-otp-submit"
                disabled={isLoading || !form.email.trim()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-950"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending One-Time Code…</span>
                  </>
                ) : (
                  <>
                    <span>Send Login Code (OTP)</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="space-y-1.5 border-t border-gray-200/80 pt-3 text-center text-xs sm:text-sm dark:border-gray-800">
            <p className="text-gray-500 dark:text-gray-400">
              Don&apos;t have an account?{' '}
              <Link
                href={signUpHref}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Create one
              </Link>
            </p>
            <p className="text-gray-500 dark:text-gray-400">
              Have a campus roster ID?{' '}
              <Link
                href={claimHref}
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <ShieldCheck size={14} />
                Claim College ID
              </Link>
            </p>
          </div>
            </div>
          </ScrollReveal>
        </div>
      )}
    </AuthSplitShell>
  );
}
