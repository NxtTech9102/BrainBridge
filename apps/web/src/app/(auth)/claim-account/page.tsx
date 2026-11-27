import type { Metadata } from 'next';

import ClaimAccountView from '../../../views/ClaimAccountView';

export const metadata: Metadata = {
  title: 'Activate College Account | SkillSwap Campus',
  robots: { index: false, follow: false },
};

export default function ClaimAccountPage() {
  return <ClaimAccountView />;
}
