import type { Metadata } from 'next';

import SignInView from '../../../views/SignInView';
import {
  extractRedirectParam,
  type RawSearchParams,
} from '../../auth-redirect';

export const metadata: Metadata = {
  title: 'Sign In | BrainBridge',
  description:
    'Sign in to BrainBridge to match with verified campus peers, manage skill exchange requests, and schedule study sessions.',
  alternates: { canonical: '/sign-in' },
  openGraph: {
    title: 'Sign In | BrainBridge',
    description:
      'Access your BrainBridge campus skill-exchange workspace using SSO, password, or a one-time email code.',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const resolved = await searchParams;
  return <SignInView initialRedirect={extractRedirectParam(resolved)} />;
}
