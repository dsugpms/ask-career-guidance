import { fail, ok } from '@/server/shared/errors';
import { getCurrentUser } from '@/server/modules/auth/auth.service';

export async function GET() {
  try {
    const user = await getCurrentUser();
    return ok({ user });
  } catch (err) {
    return fail(err);
  }
}
