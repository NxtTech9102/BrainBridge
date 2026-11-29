'use client';

import { useRef, type MouseEvent } from 'react';
import { Moon, Sun } from 'lucide-react';

import { useTheme } from '../hooks/useTheme';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    const rect = buttonRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: event.clientX, y: event.clientY };

    toggleTheme(origin);
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleClick}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="fixed bottom-5 left-4 z-40 flex size-12 cursor-pointer items-center justify-center rounded-full border border-indigo-200/80 bg-white/95 text-indigo-700 shadow-[0_8px_24px_rgba(79,70,229,0.18),0_3px_10px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:left-6 dark:border-indigo-500/35 dark:bg-gray-900/95 dark:text-amber-300 dark:shadow-[0_8px_26px_rgba(0,0,0,0.5)] dark:hover:border-indigo-400"
    >
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
