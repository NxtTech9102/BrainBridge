import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';
import ThemeToggle from '../components/ThemeToggle';
import MosaicPreloader from '../components/motion/MosaicPreloader';
import SmoothScroll from '../components/motion/SmoothScroll';
import Providers from './providers';

export const metadata: Metadata = {
  title: 'BrainBridge | Peer-to-Peer Student Skill Exchange',
  description:
    'Connect with fellow students to teach what you know and learn what you need. AI-powered roadmaps, study spots, and peer exchange.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <MosaicPreloader />
          <SmoothScroll>{children}</SmoothScroll>
          <ThemeToggle />
        </Providers>
      </body>
    </html>
  );
}
