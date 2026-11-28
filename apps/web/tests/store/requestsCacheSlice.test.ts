import { afterEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '../../src/store';
import { signOutLocal } from '../../src/store/authFlowSlice';
import {
  fetchRequests,
  respondToExchangeRequest,
  sendExchangeRequest,
  setRequestsCache,
} from '../../src/store/requestsCacheSlice';
import type { ExchangeRequest } from '../../src/types';

const sampleRequest: ExchangeRequest = {
  _id: 'r1',
  id: 'r1',
  sender: 'u2',
  recipient: 'u1',
  message: 'Let us swap React for Figma!',
  status: 'pending',
  createdAt: '2026-11-28T10:00:00.000Z',
};

describe('requestsCacheSlice', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('caches requests per user, supports optimistic accept + rollback on failure, and clears on signOutLocal', async () => {
    const store = makeStore();
    store.dispatch(setRequestsCache({ userId: 'u1', requests: [sampleRequest] }));

    // Failing PATCH should roll status back to pending
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Server error' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    const failedAction = await store.dispatch(
      respondToExchangeRequest({
        userId: 'u1',
        requestId: 'r1',
        status: 'accepted',
      })
    );
    expect(failedAction.meta.requestStatus).toBe('rejected');
    expect(store.getState().requestsCache.byUserId.u1?.requests[0]?.status).toBe(
      'pending'
    );

    // Succeeding PATCH updates to accepted
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            request: { ...sampleRequest, status: 'accepted' },
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
    );

    const okAction = await store.dispatch(
      respondToExchangeRequest({
        userId: 'u1',
        requestId: 'r1',
        status: 'accepted',
      })
    );
    expect(okAction.meta.requestStatus).toBe('fulfilled');
    expect(store.getState().requestsCache.byUserId.u1?.requests[0]?.status).toBe(
      'accepted'
    );

    // Sending a new request prepends to user's cache
    const createdReq: ExchangeRequest = {
      ...sampleRequest,
      _id: 'r2',
      id: 'r2',
      sender: 'u1',
      recipient: 'u3',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, request: createdReq }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        })
      )
    );
    await store.dispatch(
      sendExchangeRequest({ userId: 'u1', input: { recipient: 'u3' } })
    );
    expect(store.getState().requestsCache.byUserId.u1?.requests).toHaveLength(2);
    expect(store.getState().requestsCache.byUserId.u1?.requests[0]?.id).toBe(
      'r2'
    );

    // Sign out wipes private request cache
    store.dispatch(signOutLocal());
    expect(store.getState().requestsCache.byUserId).toEqual({});
  });

  it('fetches requests only when stale or missing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, requests: [sampleRequest] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const store = makeStore();
    await store.dispatch(fetchRequests({ userId: 'u1' }));
    await store.dispatch(fetchRequests({ userId: 'u1' }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
