import type { Metadata } from 'next';

import ProtectedRoute from '../../../components/ProtectedRoute';
import MyRequestsView from '../../../views/MyRequestsView';

export const metadata: Metadata = {
  title: 'My Exchange Requests | SkillSwap Campus',
  robots: { index: false, follow: false },
};

export default function RequestsPage() {
  return (
    <ProtectedRoute>
      <MyRequestsView />
    </ProtectedRoute>
  );
}
