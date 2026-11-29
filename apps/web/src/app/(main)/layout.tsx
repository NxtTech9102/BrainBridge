import type { ReactNode } from 'react';

import Footer from '../../components/Footer';
import Navbar from '../../components/Navbar';
import SkillBot from '../../components/SkillBot';
import ScrollToTop from '../../components/motion/ScrollToTop';

export default function MainGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900 transition-colors duration-300 dark:bg-gray-950 dark:text-white">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <ScrollToTop />
      <SkillBot />
    </div>
  );
}
