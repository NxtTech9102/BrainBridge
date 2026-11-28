import { describe, expect, it } from 'vitest';

import { makeStore } from '../../src/store';
import { signOutLocal } from '../../src/store/authFlowSlice';
import {
  clearBrowseFilters,
  hydratePreferences,
  setBrowseViewMode,
  setRequestsFilter,
  setSearch,
  setSelectedCourse,
  setSelectedSkill,
} from '../../src/store/preferencesSlice';

describe('preferencesSlice', () => {
  it('hydrates valid preferences safely and manages browse/request filters', () => {
    const store = makeStore();

    store.dispatch(
      hydratePreferences({
        browseViewMode: 'speed',
        requestsFilter: 'accepted',
      })
    );
    expect(store.getState().preferences.hydrated).toBe(true);
    expect(store.getState().preferences.browseViewMode).toBe('speed');
    expect(store.getState().preferences.requestsFilter).toBe('accepted');

    store.dispatch(setSearch('React'));
    store.dispatch(setSelectedCourse('CS'));
    store.dispatch(setSelectedSkill('TypeScript'));
    expect(store.getState().preferences.search).toBe('React');

    store.dispatch(clearBrowseFilters());
    expect(store.getState().preferences.search).toBe('');
    expect(store.getState().preferences.selectedCourse).toBe('');
    expect(store.getState().preferences.selectedSkill).toBe('');

    store.dispatch(setBrowseViewMode('grid'));
    store.dispatch(setRequestsFilter('pending'));
    store.dispatch(setSearch('Figma'));

    store.dispatch(signOutLocal());
    expect(store.getState().preferences.requestsFilter).toBe('all');
    expect(store.getState().preferences.search).toBe('');
    expect(store.getState().preferences.browseViewMode).toBe('grid');
  });
});
