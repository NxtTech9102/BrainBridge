import type { Metadata } from 'next';

import SignUpView from '../../../views/SignUpView';
import {
  extractRedirectParam,
  type RawSearchParams,
} from '../../auth-redirect';

export const metadata: Metadata = {
  title: 'Create Account | BrainBridge',
  description:
    'Create your BrainBridge student account to teach what you know, learn new skills from classmates, and schedule campus study sessions.',
  alternates: { canonical: '/sign-up' },
  openGraph: {
    title: 'Create Account | BrainBridge',
    description:
      'Join your verified campus skill-exchange community on BrainBridge.',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const resolved = await searchParams;
  return <SignUpView initialRedirect={extractRedirectParam(resolved)} />;
}
