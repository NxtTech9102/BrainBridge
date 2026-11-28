'use client';

import { useEffect, useRef } from 'react';

import { useAppDispatch, useAppSelector } from '../store';
import {
  hydratePreferences,
  type StoredPreferencesPayload,
} from '../store/preferencesSlice';

const PREFERENCES_STORAGE_KEY = 'skillswap:web:preferences';

function readStoredPreferences(): StoredPreferencesPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPreferencesPayload | null;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function StorePersistenceProvider() {
  const dispatch = useAppDispatch();
  const hydrateStarted = useRef(false);

  const hydrated = useAppSelector((state) => state.preferences.hydrated);
  const browseViewMode = useAppSelector(
    (state) => state.preferences.browseViewMode
  );
  const requestsFilter = useAppSelector(
    (state) => state.preferences.requestsFilter
  );

  useEffect(() => {
    if (hydrateStarted.current) return;
    hydrateStarted.current = true;
    dispatch(hydratePreferences(readStoredPreferences()));
  }, [dispatch]);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    try {
      const payload: StoredPreferencesPayload = {
        browseViewMode,
        requestsFilter,
      };
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Best-effort persistence
    }
  }, [hydrated, browseViewMode, requestsFilter]);

  return null;
}
