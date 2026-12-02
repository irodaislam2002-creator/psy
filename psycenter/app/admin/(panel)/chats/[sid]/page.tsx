import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMessages, sessionExists } from '@/lib/db/chat';
import { ChatViewer } from '@/components/admin/ChatViewer';

export const dynamic = 'force-dynamic';

export default async function ChatPage({ params }: { params: Promise<{ sid: string }> }) {
  const { sid } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(sid) || !(await sessionExists(sid))) notFound();
  return (
    <>
      <p>
        <Link href="/admin/chats">← Журнал чатов</Link>
      </p>
      <h1>Диалог</h1>
      <ChatViewer sid={sid} initial={await getMessages(sid)} />
    </>
  );
}
