import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { signOutLocal } from './authFlowSlice';

export type BrowseViewMode = 'grid' | 'speed';
export type RequestsFilter = 'all' | 'pending' | 'accepted' | 'declined';

export interface StoredPreferencesPayload {
  browseViewMode?: BrowseViewMode;
  requestsFilter?: RequestsFilter;
}

export interface PreferencesState {
  hydrated: boolean;
  browseViewMode: BrowseViewMode;
  requestsFilter: RequestsFilter;
  search: string;
  selectedCourse: string;
  selectedSkill: string;
}

const initialState: PreferencesState = {
  hydrated: false,
  browseViewMode: 'grid',
  requestsFilter: 'all',
  search: '',
  selectedCourse: '',
  selectedSkill: '',
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    hydratePreferences(
      state,
      action: PayloadAction<StoredPreferencesPayload | null | undefined>
    ) {
      state.hydrated = true;
      if (
        action.payload?.browseViewMode === 'grid' ||
        action.payload?.browseViewMode === 'speed'
      ) {
        state.browseViewMode = action.payload.browseViewMode;
      }
      if (
        action.payload?.requestsFilter === 'all' ||
        action.payload?.requestsFilter === 'pending' ||
        action.payload?.requestsFilter === 'accepted' ||
        action.payload?.requestsFilter === 'declined'
      ) {
        state.requestsFilter = action.payload.requestsFilter;
      }
    },
    setBrowseViewMode(state, action: PayloadAction<BrowseViewMode>) {
      state.browseViewMode = action.payload;
    },
    setRequestsFilter(state, action: PayloadAction<RequestsFilter>) {
      state.requestsFilter = action.payload;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setSelectedCourse(state, action: PayloadAction<string>) {
      state.selectedCourse = action.payload;
    },
    setSelectedSkill(state, action: PayloadAction<string>) {
      state.selectedSkill = action.payload;
    },
    clearBrowseFilters(state) {
      state.search = '';
      state.selectedCourse = '';
      state.selectedSkill = '';
    },
  },
  extraReducers: (builder) => {
    builder.addCase(signOutLocal, (state) => {
      state.requestsFilter = 'all';
      state.search = '';
      state.selectedCourse = '';
      state.selectedSkill = '';
    });
  },
});

export const {
  clearBrowseFilters,
  hydratePreferences,
  setBrowseViewMode,
  setRequestsFilter,
  setSearch,
  setSelectedCourse,
  setSelectedSkill,
} = preferencesSlice.actions;

export const preferencesReducer = preferencesSlice.reducer;
