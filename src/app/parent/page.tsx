import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { ParentPortalClient } from '@/components/portals/ParentPortalClient';

export const dynamic = 'force-dynamic';

export default async function ParentPortalPage() {
  const user = await getCurrentUser();
  if (!user || (!user.roles.includes('PARENT') && !user.roles.includes('ADMIN'))) {
    redirect('/login?tab=parent');
  }
  return <ParentPortalClient />;
}
