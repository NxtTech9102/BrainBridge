import type { ReactNode } from 'react';

import Navbar from '../../components/Navbar';

export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900 transition-colors duration-300 dark:bg-gray-950 dark:text-white">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
