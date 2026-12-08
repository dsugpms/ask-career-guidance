import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { CounsellorWorkspaceClient } from '@/components/portals/CounsellorWorkspaceClient';

export const dynamic = 'force-dynamic';

export default async function CounsellorPage() {
  const user = await getCurrentUser();
  if (!user || (!user.roles.includes('COUNSELLOR') && !user.roles.includes('ADMIN'))) {
    redirect('/login?tab=staff');
  }
  return <CounsellorWorkspaceClient counsellorName={user.fullName} />;
}
