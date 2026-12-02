import { readSid, toPublic } from '@/lib/chat/session';
import { getMessages } from '@/lib/db/chat';
import { json } from '@/lib/request';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sid = await readSid();
  return json({ messages: sid ? toPublic(await getMessages(sid)) : [] });
}
