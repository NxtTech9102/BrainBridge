'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

export interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isPending } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      const target = pathname || '/';
      router.replace(`/sign-in?redirect=${encodeURIComponent(target)}`);
    }
  }, [isPending, isAuthenticated, pathname, router]);

  if (isPending || !isAuthenticated) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-400 dark:text-gray-500">
          <Loader2 size={32} className="animate-spin text-indigo-500" />
          <p className="text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
