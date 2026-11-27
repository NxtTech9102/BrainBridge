import type { Metadata } from 'next';
import { Suspense } from 'react';

import SignInView from '../../../views/SignInView';

export const metadata: Metadata = {
  title: 'Sign In | SkillSwap Campus',
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <Suspense>
      <SignInView />
    </Suspense>
  );
}
