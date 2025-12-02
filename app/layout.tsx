import type { Metadata } from 'next';
import './globals.css';
import ToasterProvider from '@/components/ToasterProvider';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: 'VPrint Kiosk',
  description: 'Smart printing kiosk for students',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-y-auto" suppressHydrationWarning>
        {children}
        <ToasterProvider />
        <Analytics />
      </body>
    </html>
  );
}

