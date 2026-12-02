import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBlockDef } from '@/lib/content/schema';
import type { ContentKey } from '@/lib/content/types';
import { getBlock } from '@/lib/db/content';
import { BlockEditor } from '@/components/admin/BlockEditor';

export const dynamic = 'force-dynamic';

export default async function ContentEdit({ params }: { params: Promise<{ key: string }> }) {
  const def = getBlockDef((await params).key);
  if (!def) notFound();
  const value = await getBlock(def.key as ContentKey);
  return (
    <>
      <p>
        <Link href="/admin/content">← Все блоки</Link>
      </p>
      <h1>{def.title}</h1>
      <p className="a-muted">{def.description}</p>
      <BlockEditor
        blockKey={def.key}
        fields={def.fields}
        initial={value as unknown as Record<string, unknown>}
      />
    </>
  );
}
