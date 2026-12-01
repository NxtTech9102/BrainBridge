import type { Metadata } from 'next';

import ClaimAccountView from '../../../views/ClaimAccountView';
import {
  extractRedirectParam,
  type RawSearchParams,
} from '../../auth-redirect';

export const metadata: Metadata = {
  title: 'Activate College Account | BrainBridge',
  description:
    'Verify your official College Student ID against your campus roster to activate your BrainBridge account.',
  alternates: { canonical: '/claim-account' },
  robots: { index: false, follow: false },
};

export default async function ClaimAccountPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const resolved = await searchParams;
  return <ClaimAccountView initialRedirect={extractRedirectParam(resolved)} />;
}
