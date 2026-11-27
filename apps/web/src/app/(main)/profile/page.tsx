import type { Metadata } from 'next';
import { Suspense } from 'react';

import ProtectedRoute from '../../../components/ProtectedRoute';
import EditProfileView from '../../../views/EditProfileView';

export const metadata: Metadata = {
  title: 'My Profile | SkillSwap Campus',
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <Suspense>
        <EditProfileView />
      </Suspense>
    </ProtectedRoute>
  );
}
