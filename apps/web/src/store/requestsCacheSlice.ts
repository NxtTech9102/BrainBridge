import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';

import {
  createRequest,
  getRequests,
  updateRequestStatus,
} from '../services/requestService';
import type {
  CreateRequestInput,
  ExchangeRequest,
  UpdatableRequestStatus,
} from '../types';
import { getErrorMessage } from '../utils/errors';
import { signOutLocal } from './authFlowSlice';

export const REQUESTS_CACHE_TTL_MS = 20_000;

export interface RequestsUserSnapshot {
  requests: ExchangeRequest[];
  updatedAt: number;
}

export interface RequestsCacheState {
  byUserId: Record<string, RequestsUserSnapshot>;
  loading: boolean;
  error: string;
}

interface RequestsSliceRoot {
  requestsCache: RequestsCacheState;
}

const initialState: RequestsCacheState = {
  byUserId: {},
  loading: false,
  error: '',
};

export function isRequestsCacheStale(
  updatedAt: number | undefined,
  now = Date.now()
): boolean {
  if (updatedAt === undefined) return true;
  return now - updatedAt > REQUESTS_CACHE_TTL_MS;
}

export const fetchRequests = createAsyncThunk<
  { userId: string; requests: ExchangeRequest[] },
  { userId: string; force?: boolean },
  { state: RequestsSliceRoot; rejectValue: string }
>(
  'requestsCache/fetchRequests',
  async ({ userId }, { rejectWithValue }) => {
    try {
      const data = await getRequests();
      return { userId, requests: Array.isArray(data) ? data : [] };
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to load requests.'));
    }
  },
  {
    condition: ({ userId, force }, { getState }) => {
      if (!userId) return false;
      if (force) return true;
      const { loading, byUserId } = getState().requestsCache;
      if (loading) return false;
      const existing = byUserId[userId];
      return !existing || isRequestsCacheStale(existing.updatedAt);
    },
  }
);

export const sendExchangeRequest = createAsyncThunk<
  { userId: string; request: ExchangeRequest },
  { userId: string; input: CreateRequestInput },
  { rejectValue: string }
>(
  'requestsCache/sendExchangeRequest',
  async ({ userId, input }, { rejectWithValue }) => {
    try {
      const created = await createRequest(input);
      return { userId, request: created };
    } catch (err) {
      return rejectWithValue(
        getErrorMessage(err, 'Could not send the request.')
      );
    }
  }
);

export const respondToExchangeRequest = createAsyncThunk<
  { userId: string; requestId: string; request: ExchangeRequest },
  { userId: string; requestId: string; status: UpdatableRequestStatus },
  { rejectValue: string }
>(
  'requestsCache/respondToExchangeRequest',
  async ({ userId, requestId, status }, { rejectWithValue }) => {
    try {
      const updated = await updateRequestStatus(requestId, status);
      return { userId, requestId, request: updated };
    } catch (err) {
      return rejectWithValue(
        getErrorMessage(err, `Could not mark request as ${status}.`)
      );
    }
  }
);

const requestsCacheSlice = createSlice({
  name: 'requestsCache',
  initialState,
  reducers: {
    setRequestsCache(
      state,
      action: PayloadAction<{ userId: string; requests: ExchangeRequest[] }>
    ) {
      state.byUserId[action.payload.userId] = {
        requests: action.payload.requests,
        updatedAt: Date.now(),
      };
      state.loading = false;
      state.error = '';
    },
    clearRequestsCache(state) {
      state.byUserId = {};
      state.loading = false;
      state.error = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signOutLocal, (state) => {
        state.byUserId = {};
        state.loading = false;
        state.error = '';
      })
      .addCase(fetchRequests.pending, (state, action) => {
        const existing = state.byUserId[action.meta.arg.userId];
        if (!existing) {
          state.loading = true;
        }
        state.error = '';
      })
      .addCase(fetchRequests.fulfilled, (state, action) => {
        state.byUserId[action.payload.userId] = {
          requests: action.payload.requests,
          updatedAt: Date.now(),
        };
        state.loading = false;
        state.error = '';
      })
      .addCase(fetchRequests.rejected, (state, action) => {
        state.loading = false;
        const existing = state.byUserId[action.meta.arg.userId];
        if (!existing) {
          state.error = action.payload ?? 'Failed to load requests.';
        }
      })
      .addCase(sendExchangeRequest.fulfilled, (state, action) => {
        const { userId, request } = action.payload;
        const current = state.byUserId[userId]?.requests ?? [];
        state.byUserId[userId] = {
          requests: [request, ...current],
          updatedAt: Date.now(),
        };
      })
      .addCase(respondToExchangeRequest.pending, (state, action) => {
        const { userId, requestId, status } = action.meta.arg;
        const snapshot = state.byUserId[userId];
        if (!snapshot) return;
        snapshot.requests = snapshot.requests.map((r) =>
          (r._id || r.id) === requestId ? { ...r, status } : r
        );
      })
      .addCase(respondToExchangeRequest.fulfilled, (state, action) => {
        const { userId, requestId, request } = action.payload;
        const snapshot = state.byUserId[userId];
        if (!snapshot) return;
        snapshot.requests = snapshot.requests.map((r) =>
          (r._id || r.id) === requestId ? { ...r, ...request } : r
        );
        snapshot.updatedAt = Date.now();
      })
      .addCase(respondToExchangeRequest.rejected, (state, action) => {
        const { userId, requestId } = action.meta.arg;
        const snapshot = state.byUserId[userId];
        if (!snapshot) return;
        snapshot.requests = snapshot.requests.map((r) =>
          (r._id || r.id) === requestId ? { ...r, status: 'pending' } : r
        );
      });
  },
});

export const { clearRequestsCache, setRequestsCache } =
  requestsCacheSlice.actions;

export const requestsCacheReducer = requestsCacheSlice.reducer;
