import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';
import Providers from './providers';

export const metadata: Metadata = {
  title: 'SkillSwap Campus | Peer-to-Peer Student Skill Exchange',
  description:
    'Connect with fellow students to teach what you know and learn what you need. AI-powered roadmaps, study spots, and peer exchange.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
