import type { Metadata } from 'next';
import '@fontsource-variable/montserrat';
import './globals.css';

export const metadata: Metadata = { title: 'ОПОРА' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
