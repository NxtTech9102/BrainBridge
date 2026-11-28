'use client';

import type { ReactNode } from 'react';
import { Provider } from 'react-redux';

import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import StorePersistenceProvider from '../providers/StorePersistenceProvider';
import { store } from '../store';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <StorePersistenceProvider />
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </Provider>
  );
}
