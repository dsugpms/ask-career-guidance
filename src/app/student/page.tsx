import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { StudentPortalClient } from '@/components/portals/StudentPortalClient';

export const dynamic = 'force-dynamic';

export default async function StudentPortalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?tab=student');
  }
  if (!user.studentId) {
    redirect('/login?tab=student');
  }
  return <StudentPortalClient />;
}
