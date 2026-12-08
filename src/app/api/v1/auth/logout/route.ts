import prisma from '@/lib/prisma';
import { ok, fail } from '@/server/shared/errors';
import {
  clearSessionCookie,
  getCurrentUser,
} from '@/server/modules/auth/auth.service';

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (user) {
      await prisma.session.updateMany({
        where: { tokenJti: user.jti },
        data: { revokedAt: new Date() },
      });
      await prisma.authEvent.create({
        data: {
          userId: user.id,
          identifier: user.email ?? user.phone ?? user.id,
          eventType: 'LOGOUT',
        },
      });
    }
    await clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return fail(err);
  }
}
