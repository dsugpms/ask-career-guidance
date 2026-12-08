import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/modules/auth/auth.service';
import { AdminConsoleClient } from '@/components/portals/AdminConsoleClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || (!user.roles.includes('ADMIN') && !user.roles.includes('STAFF'))) {
    redirect('/login?tab=staff');
  }
  return <AdminConsoleClient adminName={user.fullName} roles={user.roles} />;
}
