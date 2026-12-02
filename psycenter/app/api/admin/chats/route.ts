import { listSessions } from '@/lib/db/chat';
import { guard } from '@/lib/admin-api';
import { json } from '@/lib/request';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = await guard(req, false);
  if (denied) return denied;
  return json({ items: await listSessions() });
}
