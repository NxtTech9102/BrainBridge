import type { Metadata } from 'next';

import ClaimAccountView from '../../../views/ClaimAccountView';

export const metadata: Metadata = {
  title: 'Activate College Account | BrainBridge',
  robots: { index: false, follow: false },
};

export default function ClaimAccountPage() {
  return <ClaimAccountView />;
}
