'use client';

import type { ReactNode } from 'react';

export default function Template({ children }: { children: ReactNode }) {
  return (
    <div className="animate-page-fade flex min-h-screen min-w-0 flex-col">
      {children}
    </div>
  );
}
