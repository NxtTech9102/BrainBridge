import type { Metadata } from 'next';

import BrowseStudentsView from '../../../views/BrowseStudentsView';

export const metadata: Metadata = {
  title: 'Browse Students | SkillSwap Campus',
};

export default function StudentsPage() {
  return <BrowseStudentsView />;
}
