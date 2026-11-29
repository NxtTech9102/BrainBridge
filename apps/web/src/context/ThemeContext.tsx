'use client';

import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import {
  createThemeTransitionController,
  type ThemeTransitionOrigin,
} from '../utils/themeTransition';

export type Theme = 'light' | 'dark';

export type ThemeOrigin = ThemeTransitionOrigin;

export interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: (origin?: ThemeOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'skillswap-theme';
const themeListeners = new Set<() => void>();

function notifyThemeChange(): void {
  for (const listener of themeListeners) {
    listener();
  }
}

function readClientTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // localStorage unavailable — fall back to light
  }
  return 'light';
}

function subscribeTheme(onStoreChange: () => void): () => void {
  themeListeners.add(onStoreChange);

  function handleStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY) {
      onStoreChange();
    }
  }

  window.addEventListener('storage', handleStorage);
  return () => {
    themeListeners.delete(onStoreChange);
    window.removeEventListener('storage', handleStorage);
  };
}

function applyThemeToDom(next: Theme): void {
  document.documentElement.classList.toggle('dark', next === 'dark');
  document.documentElement.style.colorScheme = next;
}

function writeClientTheme(next: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Continue even without storage
  }
  applyThemeToDom(next);
  notifyThemeChange();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    readClientTheme,
    () => 'light'
  );
  const transitionControllerRef = useRef<ReturnType<
    typeof createThemeTransitionController
  > | null>(null);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    writeClientTheme(next);
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    const current = readClientTheme();
    const next: Theme = current === 'dark' ? 'light' : 'dark';
    const goingDark = next === 'dark';

    transitionControllerRef.current ??= createThemeTransitionController();
    transitionControllerRef.current.run(goingDark, origin, () => {
      writeClientTheme(next);
    });
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export default ThemeContext;
