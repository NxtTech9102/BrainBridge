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
  User,
} from 'lucide-react';

import AuthSplitShell, { AuthSuccessCard } from '../components/AuthSplitShell';
import OtpVerificationCard from '../components/OtpVerificationCard';
import SocialAuthButtons from '../components/SocialAuthButtons';
import ScrollReveal from '../components/motion/ScrollReveal';
import SplitTextReveal from '../components/motion/SplitTextReveal';
import { useAuth } from '../hooks/useAuth';
import { useAuthActions } from '../hooks/useAuthActions';
import { buildAuthHref, getSafeRedirectPath } from '../lib/redirects';
import { getErrorMessage } from '../utils/errors';

export interface SignUpViewProps {
  initialRedirect?: string;
}

export default function SignUpView({ initialRedirect }: SignUpViewProps) {
  const router = useRouter();
  const { isAuthenticated, refreshSession } = useAuth();
  const { signUpWithPassword, verifyEmailOtp, sendEmailOtp, saveAuthToken } =
    useAuthActions();

  const rawRedirect = initialRedirect ?? null;
  const postSignUpTarget = getSafeRedirectPath(rawRedirect, '/profile?welcome=1');
  const linkRedirect = getSafeRedirectPath(rawRedirect, '/');
  const signInHref = buildAuthHref('/sign-in', rawRedirect);
  const claimHref = buildAuthHref('/claim-account', rawRedirect);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [authSuccess, setAuthSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
      router.replace(linkRedirect === '/' ? '/profile' : linkRedirect);
    }
  }, [isAuthenticated, authSuccess, router, linkRedirect]);

  function completeSignUp() {
    setAuthSuccess(true);
    redirectTimerRef.current = window.setTimeout(() => {
      router.replace(postSignUpTarget);
    }, 500);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setIsLoading(true);
    const result = await signUpWithPassword({
      name: form.name,
      email: form.email,
      password: form.password,
    });

    if (result.ok) {
      setStep('otp');
    } else {
      setError(
        result.errorMessage ?? 'Could not create account. Please try again.'
      );
    }
    setIsLoading(false);
  }

  async function handleVerifyOtp(otpCode: string) {
    setIsVerifyingOtp(true);
    setOtpError('');

    try {
      const res = await verifyEmailOtp(form.email, otpCode);
      if (!res.ok) {
        setOtpError(res.errorMessage ?? 'Invalid or expired verification code.');
        setIsVerifyingOtp(false);
        return;
      }

      if (res.token) saveAuthToken(res.token);
      await refreshSession(res.token);
      completeSignUp();
    } catch (err) {
      setOtpError(
        getErrorMessage(
          err,
          'Verification failed. Please check the code and try again.'
        )
      );
      setIsVerifyingOtp(false);
    }
  }

  async function handleResendOtp() {
    const res = await sendEmailOtp(form.email, 'email-verification');
    if (!res.ok) {
      const msg = res.errorMessage ?? 'Could not resend verification code.';
      setOtpError(msg);
      throw new Error(msg);
    }
  }

  return (
    <AuthSplitShell alternateHref={signInHref} alternateLabel="Sign In">
      {authSuccess ? (
        <AuthSuccessCard
          title="Account Created"
          subtitle="Welcome to BrainBridge. Preparing your workspace…"
        />
      ) : step === 'otp' ? (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-7 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <OtpVerificationCard
            email={form.email}
            title="Verify your email"
            subtitle="We've sent a 6-digit verification code to"
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={() => {
              setStep('form');
              setOtpError('');
            }}
            isVerifying={isVerifyingOtp}
            error={otpError}
            clearError={() => setOtpError('')}
          />
          <p className="text-center text-xs text-gray-500 dark:text-gray-400">
            Already verified or want another method?{' '}
            <Link
              href={signInHref}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Sign in
            </Link>
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="space-y-1">
            <SplitTextReveal
              as="h1"
              mode="intro"
              maxDelayMs={240}
              ariaLabel="Create your account"
              className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              Create your account
            </SplitTextReveal>
            <ScrollReveal mode="intro" delayMs={70}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Join verified peers on campus to teach and learn skills.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal mode="intro" delayMs={120}>
            <div className="space-y-3.5">
              <SocialAuthButtons callbackUrl={linkRedirect} onError={setError} />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form
            id="sign-up-form"
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-3"
            noValidate
          >
            <div>
              <label
                htmlFor="signup-name"
                className="mb-1 block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
              >
                Full name
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                  placeholder="Alex Johnson"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-email"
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
                  id="signup-email"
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1 block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                    placeholder="Min. 8 chars"
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 font-mono text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-confirm-password"
                  className="mb-1 block text-xs font-semibold tracking-wide text-gray-800 dark:text-gray-200"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                    placeholder="Repeat password"
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 font-mono text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>

            <button
              id="signup-submit"
              type="submit"
              disabled={isLoading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-950"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Sending Verification Code…</span>
                </>
              ) : (
                <>
                  <span>Create Account &amp; Verify Email</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="space-y-1.5 border-t border-gray-200/80 pt-3 text-center text-xs sm:text-sm dark:border-gray-800">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              By creating an account you agree to our{' '}
              <span className="text-indigo-600 dark:text-indigo-400">
                Terms of Service
              </span>
              .
            </p>
            <p className="text-gray-500 dark:text-gray-400">
              Already have an account?{' '}
              <Link
                href={signInHref}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Sign in
              </Link>
              {' · '}
              <Link
                href={claimHref}
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <ShieldCheck size={14} />
                Activate College ID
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
