import type { Metadata, Viewport } from 'next';
import { getBlock } from '@/lib/db/content';
import { env } from '@/lib/env';
import { ChatWidget } from '@/components/chat/ChatWidget';
import { SiteMotion } from '@/components/site/SiteMotion';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getBlock('seo');
  return {
    metadataBase: new URL(env.siteUrl),
    title: seo.title,
    description: seo.description,
    openGraph: { title: seo.title, description: seo.description, type: 'website', locale: 'ru_RU' },
    other: { 'page-type': 'service', 'site-kind': 'other' },
  };
}

export const viewport: Viewport = { themeColor: '#1C3D7A', width: 'device-width', initialScale: 1 };

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const assistant = await getBlock('assistant');
  return (
    <>
      {children}
      <SiteMotion />
      <ChatWidget
        config={{
          name: assistant.name,
          greeting: assistant.greeting,
          quick: assistant.quick,
          disclaimer: assistant.disclaimer,
        }}
      />
    </>
  );
}
