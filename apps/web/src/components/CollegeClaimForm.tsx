'use client';

import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { useAuthActions } from '../hooks/useAuthActions';
import type { ClaimAccountLookupResponse } from '../types';
import { getErrorMessage } from '../utils/errors';
import OtpVerificationCard from './OtpVerificationCard';

export interface CollegeClaimFormProps {
  onCancel?: () => void;
}

export default function CollegeClaimForm({ onCancel }: CollegeClaimFormProps) {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const {
    lookupClaimAccount,
    sendClaimAccountOtp,
    verifyClaimAccount,
    saveAuthToken,
  } = useAuthActions();

  const [step, setStep] = useState<'lookup' | 'otp'>('lookup');
  const [form, setForm] = useState({
    institutionSlug: 'apex-tech',
    studentId: '',
    email: '',
  });

  const [studentInfo, setStudentInfo] =
    useState<ClaimAccountLookupResponse | null>(null);
  const [error, setError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleLookup(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!form.institutionSlug.trim()) {
      setError('Please provide your College / Campus Slug (e.g. apex-tech).');
      return;
    }
    if (!form.studentId.trim()) {
      setError('Please provide your College Student ID or Roll Number.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please provide your registered College Email address.');
      return;
    }

    setIsLoading(true);

    try {
      const lookupResult = await lookupClaimAccount(form);
      setStudentInfo(lookupResult);
      await sendClaimAccountOtp(form);
      setStep('otp');
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Verification failed. Please check that your Student ID and Email match your college enrollment record.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerifyOtp(otpCode: string) {
    setIsVerifyingOtp(true);
    setOtpError('');

    try {
      const result = await verifyClaimAccount({
        institutionSlug: form.institutionSlug,
        studentId: form.studentId,
        email: form.email,
        otp: otpCode,
      });

      if (result.token) {
        saveAuthToken(result.token);
      }
      await refreshSession(result.token);
      router.replace('/profile?welcome=verified');
    } catch (err) {
      setOtpError(
        getErrorMessage(
          err,
          'Invalid or expired verification code. Please try again.'
        )
      );
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  async function handleResendOtp() {
    try {
      await sendClaimAccountOtp(form);
    } catch (err) {
      setOtpError(
        getErrorMessage(err, 'Could not resend verification code.')
      );
      throw err;
    }
  }

  if (step === 'otp') {
    return (
      <div className="space-y-4">
        {studentInfo && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2
                size={15}
                className="text-emerald-600 dark:text-emerald-400"
              />
              <span>Enrollment Record Verified</span>
            </div>
            <p className="mt-1 pl-5 text-emerald-700 dark:text-emerald-400">
              Student:{' '}
              <strong className="font-medium">{studentInfo.studentName}</strong>{' '}
              • {studentInfo.course} ({studentInfo.department}) at{' '}
              {studentInfo.institutionName}
            </p>
          </div>
        )}

        <OtpVerificationCard
          email={form.email}
          title="Verify College Identity"
          subtitle="We've sent a 6-digit dual-binding verification code to your official email"
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={() => {
            setStep('lookup');
            setOtpError('');
          }}
          isVerifying={isVerifyingOtp}
          error={otpError}
          clearError={() => setOtpError('')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-900 dark:border-indigo-900/40 dark:bg-indigo-950/40 dark:text-indigo-200">
        <div className="flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-300">
          <ShieldCheck size={16} />
          <span>College Whitelist &amp; Anti-Impersonation</span>
        </div>
        <p className="mt-1 text-indigo-800/80 dark:text-indigo-300/80">
          Your account is validated directly against your university
          administration&apos;s enrolled student roster. Only verified students
          receive the official campus badge.
        </p>
      </div>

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
        onSubmit={(e) => void handleLookup(e)}
        className="space-y-4"
        noValidate
      >
        <div>
          <label
            htmlFor="claim-institution-slug"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            College / Campus Identifier
          </label>
          <div className="relative">
            <Building2
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="claim-institution-slug"
              type="text"
              name="institutionSlug"
              value={form.institutionSlug}
              onChange={handleChange}
              required
              placeholder="e.g. apex-tech"
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
            />
          </div>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            The unique code for your college (e.g.{' '}
            <code className="font-mono">apex-tech</code>).
          </p>
        </div>

        <div>
          <label
            htmlFor="claim-student-id"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            College Roll No / Student ID
          </label>
          <div className="relative">
            <BadgeCheck
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="claim-student-id"
              type="text"
              name="studentId"
              value={form.studentId}
              onChange={handleChange}
              required
              placeholder="e.g. CS-2024-042 or 21BCE1042"
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
            />
          </div>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            The exact Roll Number printed on your student ID card or portal.
          </p>
        </div>

        <div>
          <label
            htmlFor="claim-email"
            className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Official Registered Email
          </label>
          <div className="relative">
            <Mail
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="claim-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
              placeholder="e.g. alex@apex.edu"
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-indigo-400"
            />
          </div>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Must match the email registered on your college administration
            record.
          </p>
        </div>

        <button
          type="submit"
          id="claim-submit-btn"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-gray-900"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Verifying Roster &amp; Sending Code…
            </>
          ) : (
            <>
              <GraduationCap size={16} />
              Verify &amp; Send College OTP
            </>
          )}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full text-center text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            Switch back to standard sign in / sign up
          </button>
        )}
      </form>
    </div>
  );
}
