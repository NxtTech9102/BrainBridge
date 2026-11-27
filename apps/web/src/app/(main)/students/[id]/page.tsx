import type { Metadata } from 'next';

import StudentProfileView from '../../../../views/StudentProfileView';

export const metadata: Metadata = {
  title: 'Student Profile | SkillSwap Campus',
};

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StudentProfileView studentId={id} />;
}
