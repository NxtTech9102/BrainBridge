'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import AuthSplitShell, { AuthSuccessCard } from '../components/AuthSplitShell';
import CollegeClaimForm from '../components/CollegeClaimForm';
import ScrollReveal from '../components/motion/ScrollReveal';
import SplitTextReveal from '../components/motion/SplitTextReveal';
import { buildAuthHref, getSafeRedirectPath } from '../lib/redirects';

export interface ClaimAccountViewProps {
  initialRedirect?: string;
}

export default function ClaimAccountView({
  initialRedirect,
}: ClaimAccountViewProps) {
  const router = useRouter();
  const rawRedirect = initialRedirect ?? null;
  const redirectTo = getSafeRedirectPath(
    rawRedirect,
    '/profile?welcome=verified'
  );
  const signInHref = buildAuthHref('/sign-in', rawRedirect);
  const signUpHref = buildAuthHref('/sign-up', rawRedirect);

  const [claimSuccess, setClaimSuccess] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function handleClaimSuccess() {
    setClaimSuccess(true);
    redirectTimerRef.current = window.setTimeout(() => {
      router.replace(redirectTo);
    }, 500);
  }

  return (
    <AuthSplitShell alternateHref={signInHref} alternateLabel="Sign In">
      {claimSuccess ? (
        <AuthSuccessCard
          title="Campus ID Verified"
          subtitle="Your college enrollment is confirmed. Redirecting…"
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-1">
            <SplitTextReveal
              as="h1"
              mode="intro"
              maxDelayMs={240}
              ariaLabel="Activate Campus Account"
              className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white"
            >
              Activate Campus Account
            </SplitTextReveal>
            <ScrollReveal mode="intro" delayMs={70}>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Verify your College Student ID against your campus roster.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal mode="intro" delayMs={120}>
            <div className="space-y-4">
              <CollegeClaimForm
                redirectTo={redirectTo}
                onSuccess={handleClaimSuccess}
              />

              <div className="border-t border-gray-200/80 pt-3 text-center text-xs sm:text-sm dark:border-gray-800">
                <p className="text-gray-500 dark:text-gray-400">
                  Already verified?{' '}
                  <Link
                    href={signInHref}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Sign in
                  </Link>
                  {' · '}
                  <Link
                    href={signUpHref}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Create account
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
