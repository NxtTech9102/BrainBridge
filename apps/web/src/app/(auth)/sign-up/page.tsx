import type { Metadata } from 'next';

import SignUpView from '../../../views/SignUpView';

export const metadata: Metadata = {
  title: 'Sign Up | BrainBridge',
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  return <SignUpView />;
}
